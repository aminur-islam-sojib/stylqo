import { NextResponse } from "next/server";
import { checkoutSchema } from "@/lib/validators/checkout.schema";
import { normalizeBDPhone } from "@/lib/format";
import { checkRateLimit } from "@/lib/rate-limit";
import { getCurrentUser } from "@/server/auth/guards";
import {
  createCodOrder,
  hashIp,
  OrderError,
} from "@/server/services/order.service";

function getClientIp(req: Request): string | null {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || null;
  return req.headers.get("x-real-ip") ?? null;
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid checkout details" },
      { status: 400 },
    );
  }

  // Honeypot check: bots often fill hidden fields
  if (parsed.data.website) {
    return NextResponse.json(
      { error: "Unable to process order" },
      { status: 400 },
    );
  }

  const clientIp = getClientIp(req);
  const ipHash = hashIp(clientIp) ?? "unknown";
  const normalizedPhone = normalizeBDPhone(parsed.data.phone);

  // Rate limit by IP and phone number (prevents COD spam floods)
  const [ipLimit, phoneLimit] = await Promise.all([
    checkRateLimit({
      key: `rl:order:ip:${ipHash}`,
      limit: 5,
      windowSec: 600, // 5 orders / 10 min per IP
    }),
    checkRateLimit({
      key: `rl:order:phone:${normalizedPhone}`,
      limit: 3,
      windowSec: 600, // 3 orders / 10 min per phone
    }),
  ]);

  if (!ipLimit.allowed || !phoneLimit.allowed) {
    const retryAfter = Math.max(
      ipLimit.retryAfterSec,
      phoneLimit.retryAfterSec,
    );
    return NextResponse.json(
      { error: "Too many order attempts. Please try again in a few minutes." },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfter) },
      },
    );
  }

  try {
    const user = await getCurrentUser();
    const order = await createCodOrder(parsed.data, {
      userId: user?.id ?? null,
      ipAddress: clientIp,
    });

    return NextResponse.json(order, { status: 201 });
  } catch (err) {
    if (err instanceof OrderError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.statusCode },
      );
    }
    console.error("COD order creation failed:", err);
    return NextResponse.json(
      { error: "Could not place your order. Please try again." },
      { status: 500 },
    );
  }
}
