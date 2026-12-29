import { NextResponse } from "next/server";
import { prisma } from "@/server/db/prisma";
import { trackOrderSchema } from "@/lib/validators/checkout.schema";
import { getClientIp } from "@/lib/client-ip";
import { normalizeBDPhone } from "@/lib/format";
import { checkRateLimit } from "@/lib/rate-limit";
import { grantOrderReceiptCookie } from "@/server/auth/order-receipt";
import { hashIp } from "@/server/services/order.service";

export async function GET(req: Request) {
  const ipHash = hashIp(getClientIp(req)) ?? "unknown";
  const ipRate = await checkRateLimit({
    key: `rl:track:ip:${ipHash}`,
    limit: 20,
    windowSec: 600,
  });

  if (!ipRate.allowed) {
    return NextResponse.json(
      {
        error: "Too many tracking requests. Please try again in a few minutes.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(ipRate.retryAfterSec) },
      },
    );
  }

  const { searchParams } = new URL(req.url);
  const parsed = trackOrderSchema.safeParse({
    orderNo: searchParams.get("orderNo") ?? "",
    phone: searchParams.get("phone") ?? "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid tracking details" },
      { status: 400 },
    );
  }

  const orderNo = parsed.data.orderNo.trim().toUpperCase();
  const phone = normalizeBDPhone(parsed.data.phone);

  const phoneRate = await checkRateLimit({
    key: `rl:track:phone:${phone}`,
    limit: 20,
    windowSec: 600,
  });

  if (!phoneRate.allowed) {
    return NextResponse.json(
      {
        error: "Too many tracking requests. Please try again in a few minutes.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(phoneRate.retryAfterSec) },
      },
    );
  }

  const order = await prisma.order.findFirst({
    where: { orderNo, phone },
    select: {
      orderNo: true,
      customerName: true,
      district: true,
      area: true,
      shippingName: true,
      subtotal: true,
      discountTotal: true,
      deliveryFee: true,
      total: true,
      paymentMethod: true,
      paymentStatus: true,
      orderStatus: true,
      courierName: true,
      courierTrackingId: true,
      createdAt: true,
      items: {
        select: {
          id: true,
          productName: true,
          size: true,
          color: true,
          qty: true,
          unitPrice: true,
          lineTotal: true,
        },
      },
      statusHistory: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          toStatus: true,
          createdAt: true,
        },
      },
    },
  });

  if (!order) {
    return NextResponse.json(
      { error: "No order found matching that order number and phone." },
      { status: 404 },
    );
  }

  await grantOrderReceiptCookie(order.orderNo);

  return NextResponse.json(order, {
    headers: { "Cache-Control": "no-store" },
  });
}
