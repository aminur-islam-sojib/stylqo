import "server-only";
import Redis from "ioredis";

const globalForRedis = globalThis as unknown as {
  redisClient: Redis | undefined;
};

function getRedis(): Redis | null {
  const url = process.env.REDIS_URL;
  if (!url) return null;

  if (!globalForRedis.redisClient) {
    globalForRedis.redisClient = new Redis(url, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      lazyConnect: true,
    });
    globalForRedis.redisClient.on("error", () => {
      // Prevent unhandled error crashes in dev if Redis restarts
    });
  }
  return globalForRedis.redisClient;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export async function checkRateLimit(params: {
  key: string;
  limit: number;
  windowSec: number;
}): Promise<RateLimitResult> {
  const redis = getRedis();
  if (!redis) {
    return { allowed: true, remaining: params.limit, retryAfterSec: 0 };
  }

  try {
    if (redis.status === "wait") {
      await redis.connect();
    }

    const current = await redis.incr(params.key);
    if (current === 1) {
      await redis.expire(params.key, params.windowSec);
    }

    if (current > params.limit) {
      const ttl = await redis.ttl(params.key);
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
  } catch {
    // Fail open so checkout never breaks if Redis is temporarily unreachable
    return { allowed: true, remaining: params.limit, retryAfterSec: 0 };
  }
}
