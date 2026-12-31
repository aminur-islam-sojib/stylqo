import "server-only";
import Redis from "ioredis";

interface MemoryEntry {
  count: number;
  resetAt: number;
}

const MAX_MEMORY_ENTRIES = 10_000;
const WARN_COOLDOWN_MS = 60_000;

const globalForRateLimit = globalThis as unknown as {
  redisClient: Redis | undefined;
  memoryRateLimits: Map<string, MemoryEntry> | undefined;
  lastRedisWarnAt: number | undefined;
};

function getMemoryStore(): Map<string, MemoryEntry> {
  if (!globalForRateLimit.memoryRateLimits) {
    globalForRateLimit.memoryRateLimits = new Map<string, MemoryEntry>();
  }
  return globalForRateLimit.memoryRateLimits;
}

function warnFallback(reason: string) {
  const now = Date.now();
  const last = globalForRateLimit.lastRedisWarnAt ?? 0;
  if (now - last < WARN_COOLDOWN_MS) return;
  globalForRateLimit.lastRedisWarnAt = now;
  console.warn(
    `[rate-limit] Redis unavailable (${reason}); using in-memory fallback limiter.`,
  );
}

function getRedis(): Redis | null {
  const url = process.env.REDIS_URL;
  if (!url) return null;

  if (!globalForRateLimit.redisClient) {
    globalForRateLimit.redisClient = new Redis(url, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      lazyConnect: true,
    });
    globalForRateLimit.redisClient.on("error", () => {
      // Prevent unhandled error crashes if Redis restarts
    });
  }
  return globalForRateLimit.redisClient;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

function checkMemoryRateLimit(params: {
  key: string;
  limit: number;
  windowSec: number;
}): RateLimitResult {
  const store = getMemoryStore();
  const now = Date.now();
  const windowMs = params.windowSec * 1000;

  if (store.size >= MAX_MEMORY_ENTRIES) {
    for (const [entryKey, entry] of store) {
      if (entry.resetAt <= now) {
        store.delete(entryKey);
      }
    }
    if (store.size >= MAX_MEMORY_ENTRIES) {
      const oldestKey = store.keys().next().value;
      if (oldestKey !== undefined) store.delete(oldestKey);
    }
  }

  const existing = store.get(params.key);
  if (!existing || existing.resetAt <= now) {
    store.set(params.key, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, params.limit - 1),
      retryAfterSec: 0,
    };
  }

  existing.count += 1;
  if (existing.count > params.limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, params.limit - existing.count),
    retryAfterSec: 0,
  };
}

// Atomic INCR + EXPIRE on first hit + TTL read in one round-trip
const RATE_LIMIT_LUA = `
local current = redis.call("INCR", KEYS[1])
if current == 1 then
  redis.call("EXPIRE", KEYS[1], ARGV[1])
end
local ttl = redis.call("TTL", KEYS[1])
return { current, ttl }
`;

export async function checkRateLimit(params: {
  key: string;
  limit: number;
  windowSec: number;
}): Promise<RateLimitResult> {
  const redis = getRedis();
  if (!redis) {
    warnFallback("REDIS_URL is not configured");
    return checkMemoryRateLimit(params);
  }

  try {
    if (redis.status === "wait") {
      await redis.connect();
    }

    const res = (await redis.eval(
      RATE_LIMIT_LUA,
      1,
      params.key,
      String(params.windowSec),
    )) as [number | string, number | string];
    const current = Number(res[0]);
    const ttl = Number(res[1]);

    if (current > params.limit) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSec: ttl > 0 ? ttl : params.windowSec,
      };
    }

    return {
      allowed: true,
      remaining: Math.max(0, params.limit - current),
      retryAfterSec: 0,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "connection error";
    warnFallback(message);
    return checkMemoryRateLimit(params);
  }
}
