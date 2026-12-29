import { NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp } from "@/lib/client-ip";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  hashIp,
  OrderError,
  previewCoupon,
} from "@/server/services/order.service";

const validateCouponSchema = z.object({
  code: z.string().trim().min(1, "Enter a coupon code").max(32),
  subtotal: z.number().int().min(1),
});

export async function POST(req: Request) {
  const ipHash = hashIp(getClientIp(req)) ?? "unknown";
  const rate = await checkRateLimit({
    key: `rl:coupon:ip:${ipHash}`,
    limit: 15,
    windowSec: 600,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many coupon attempts. Please try again in a few minutes." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      },
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = validateCouponSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid coupon request" },
      { status: 400 },
    );
  }

  try {
    const result = await previewCoupon(parsed.data.code, parsed.data.subtotal);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof OrderError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.statusCode },
      );
    }
    return NextResponse.json(
      { error: "Could not validate coupon" },
      { status: 500 },
    );
  }
}
