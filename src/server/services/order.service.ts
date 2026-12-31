import "server-only";
import crypto from "crypto";
import { prisma } from "@/server/db/prisma";
import { getAuthSecret } from "@/lib/auth-config";
import { ALLOWED_ORDER_TRANSITIONS } from "@/lib/constants";
import { getAreasByDistrict } from "@/lib/bd-geo";
import { normalizeBDPhone } from "@/lib/format";
import {
  mergeAndValidateCartItems,
  planOrderTransition,
} from "@/lib/order-rules";
import {
  calculateQualifiesFreeShipping,
  matchesExpectedShippingZone,
} from "@/lib/shipping-zone";
import type { CheckoutInput } from "@/lib/validators/checkout.schema";
import type { OrderStatus } from "@/generated/prisma/client";

export class OrderError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400,
  ) {
    super(message);
    this.name = "OrderError";
  }
}

const ORDER_NO_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateOrderNo(): string {
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += ORDER_NO_ALPHABET[crypto.randomInt(0, ORDER_NO_ALPHABET.length)];
  }
  return `STQ-${code}`;
}

export function hashIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  const secret = getAuthSecret();
  return crypto.createHash("sha256").update(`${secret}:${ip}`).digest("hex");
}

function calculateDiscountAmount(params: {
  subtotal: number;
  discountType: "PERCENTAGE" | "FIXED";
  discountValue: number;
  maxDiscount: number | null;
}): number {
  let raw =
    params.discountType === "PERCENTAGE"
      ? Math.floor((params.subtotal * params.discountValue) / 100)
      : params.discountValue;

  if (params.maxDiscount !== null) {
    raw = Math.min(raw, params.maxDiscount);
  }
  return Math.max(0, Math.min(raw, params.subtotal));
}

export async function previewCoupon(rawCode: string, subtotal: number) {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    throw new OrderError("Enter a coupon code", 400);
  }

  const coupon = await prisma.coupon.findUnique({ where: { code } });
  const now = new Date();

  if (!coupon || !coupon.isActive) {
    throw new OrderError("Coupon code is invalid or inactive", 404);
  }
  if (coupon.startsAt && coupon.startsAt > now) {
    throw new OrderError("This coupon is not active yet", 400);
  }
  if (coupon.expiresAt && coupon.expiresAt < now) {
    throw new OrderError("This coupon has expired", 400);
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw new OrderError("This coupon has reached its usage limit", 400);
  }
  if (coupon.minOrderAmount !== null && subtotal < coupon.minOrderAmount) {
    throw new OrderError(
      `Minimum order amount for ${code} is ৳${coupon.minOrderAmount.toLocaleString("en-BD")}`,
      400,
    );
  }

  const discountAmount = calculateDiscountAmount({
    subtotal,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    maxDiscount: coupon.maxDiscount,
  });

  return {
    couponId: coupon.id,
    code: coupon.code,
    discountAmount,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
  };
}

export async function createCodOrder(
  input: CheckoutInput,
  context: { userId?: string | null; ipAddress?: string | null } = {},
) {
  // 1. Merge duplicate variantIds & enforce line/qty caps after merging
  const merged = mergeAndValidateCartItems(input.items);
  if (!merged.ok) {
    throw new OrderError(merged.error, 400);
  }
  const { qtyByVariant } = merged;
  const variantIds = Array.from(qtyByVariant.keys());

  const normalizedPhone = normalizeBDPhone(input.phone);
  const normalizedAltPhone = input.altPhone
    ? normalizeBDPhone(input.altPhone)
    : null;
  const ipHash = hashIp(context.ipAddress);

  return prisma.$transaction(async (tx) => {
    // 2. Fetch authoritative shipping zone & store settings
    const [zone, settings] = await Promise.all([
      tx.shippingZone.findFirst({
        where: { id: input.shippingZoneId, isActive: true },
      }),
      tx.storeSetting.findUnique({ where: { id: "default" } }),
    ]);

    if (!zone) {
      throw new OrderError("Selected delivery zone is unavailable", 400);
    }

    // 2b. Validate district/area against selected shipping zone on the server
    const districtAreas = getAreasByDistrict(input.district);
    const normalizedArea = input.area?.trim().toLowerCase() ?? "";
    const matchedArea = normalizedArea
      ? districtAreas.find((a) => a.name.toLowerCase() === normalizedArea)
      : undefined;
    if (
      !matchesExpectedShippingZone({
        zoneName: zone.name,
        district: input.district,
        areaType: matchedArea?.type ?? null,
      })
    ) {
      throw new OrderError(
        "Selected delivery zone does not match your delivery district or area",
        400,
      );
    }

    // 3. Re-fetch variants + product details directly from DB
    const variants = await tx.productVariant.findMany({
      where: { id: { in: variantIds } },
      include: {
        product: {
          include: {
            images: {
              orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
              take: 1,
              select: { objectKey: true },
            },
          },
        },
      },
    });

    if (variants.length !== variantIds.length) {
      throw new OrderError(
        "One or more items in your bag are no longer available",
        409,
      );
    }

    // 4. Compute subtotal & prepare immutable OrderItem snapshots
    let subtotal = 0;
    const orderItemSnapshots: {
      variantId: string;
      productName: string;
      sku: string;
      size: string;
      color: string;
      imageKey: string | null;
      unitPrice: number;
      qty: number;
      lineTotal: number;
    }[] = [];

    for (const variant of variants) {
      const qty = qtyByVariant.get(variant.id) ?? 0;
      if (!variant.isActive || variant.product.status !== "ACTIVE") {
        throw new OrderError(
          `"${variant.product.name}" (${variant.color}/${variant.size}) is no longer available`,
          409,
        );
      }
      if (variant.stockQty < qty) {
        throw new OrderError(
          `Only ${variant.stockQty} left for "${variant.product.name}" (${variant.color}/${variant.size})`,
          409,
        );
      }

      const unitPrice = variant.priceOverride ?? variant.product.basePrice;
      const lineTotal = unitPrice * qty;
      subtotal += lineTotal;

      orderItemSnapshots.push({
        variantId: variant.id,
        productName: variant.product.name,
        sku: variant.sku,
        size: variant.size,
        color: variant.color,
        imageKey: variant.product.images[0]?.objectKey ?? null,
        unitPrice,
        qty,
        lineTotal,
      });
    }

    // 5. Optional coupon validation & atomic usage increment
    let discountTotal = 0;
    let couponId: string | null = null;
    let couponCode: string | null = null;

    if (input.couponCode?.trim()) {
      const code = input.couponCode.trim().toUpperCase();

      // Lock coupon row so concurrent orders with the same phone cannot bypass per-customer limits
      await tx.$queryRaw`SELECT id FROM "Coupon" WHERE code = ${code} FOR UPDATE`;

      const coupon = await tx.coupon.findUnique({ where: { code } });
      const now = new Date();

      if (!coupon || !coupon.isActive) {
        throw new OrderError("Coupon code is invalid or inactive", 400);
      }
      if (coupon.startsAt && coupon.startsAt > now) {
        throw new OrderError("This coupon is not active yet", 400);
      }
      if (coupon.expiresAt && coupon.expiresAt < now) {
        throw new OrderError("This coupon has expired", 400);
      }
      if (coupon.minOrderAmount !== null && subtotal < coupon.minOrderAmount) {
        throw new OrderError(
          `Minimum order amount for ${code} is ৳${coupon.minOrderAmount.toLocaleString("en-BD")}`,
          400,
        );
      }

      // 1 use per normalized phone number, ignoring CANCELLED orders
      const priorUses = await tx.order.count({
        where: {
          couponId: coupon.id,
          phone: normalizedPhone,
          orderStatus: { not: "CANCELLED" },
        },
      });
      if (priorUses >= 1) {
        throw new OrderError(
          "This coupon has already been used with this phone number",
          409,
        );
      }

      const couponUpdate = await tx.coupon.updateMany({
        where: {
          id: coupon.id,
          ...(coupon.usageLimit !== null
            ? { usedCount: { lt: coupon.usageLimit } }
            : {}),
        },
        data: { usedCount: { increment: 1 } },
      });

      if (couponUpdate.count === 0) {
        throw new OrderError("This coupon has reached its usage limit", 409);
      }

      discountTotal = calculateDiscountAmount({
        subtotal,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        maxDiscount: coupon.maxDiscount,
      });
      couponId = coupon.id;
      couponCode = coupon.code;
    }

    // 6. Delivery fee (respect optional free-shipping threshold after discount)
    const qualifiesFreeShipping = calculateQualifiesFreeShipping({
      subtotal,
      discountTotal,
      freeShippingMin: settings?.freeShippingMin,
    });
    const afterDiscount = subtotal - discountTotal;
    const deliveryFee = qualifiesFreeShipping ? 0 : zone.fee;
    const total = afterDiscount + deliveryFee;

    // 7. Atomically decrement stock (prevents race-condition overselling)
    for (const item of orderItemSnapshots) {
      const updated = await tx.productVariant.updateMany({
        where: {
          id: item.variantId,
          isActive: true,
          stockQty: { gte: item.qty },
        },
        data: { stockQty: { decrement: item.qty } },
      });

      if (updated.count === 0) {
        throw new OrderError(
          `Insufficient stock for "${item.productName}" (${item.color}/${item.size}). Please update your bag.`,
          409,
        );
      }
    }

    // 8. Generate unique orderNo (fail loudly if all attempts collide)
    let orderNo = "";
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = generateOrderNo();
      const exists = await tx.order.findUnique({
        where: { orderNo: candidate },
        select: { id: true },
      });
      if (!exists) {
        orderNo = candidate;
        break;
      }
    }
    if (!orderNo) {
      throw new OrderError(
        "Could not generate a unique order number. Please try again.",
        503,
      );
    }

    // 9. Create Order + OrderItems + initial StatusHistory
    const order = await tx.order.create({
      data: {
        orderNo,
        userId: context.userId ?? null,
        customerName: input.customerName.trim(),
        phone: normalizedPhone,
        altPhone: normalizedAltPhone,
        email: input.email?.trim() || null,
        district: input.district.trim(),
        area: input.area?.trim() || null,
        address: input.address.trim(),
        customerNote: input.customerNote?.trim() || null,
        subtotal,
        discountTotal,
        deliveryFee,
        total,
        shippingZoneId: zone.id,
        shippingName: zone.name,
        couponId,
        couponCode,
        paymentMethod: "COD",
        paymentStatus: "UNPAID",
        orderStatus: "PENDING_CONFIRMATION",
        ipHash,
        items: {
          create: orderItemSnapshots,
        },
        statusHistory: {
          create: {
            fromStatus: null,
            toStatus: "PENDING_CONFIRMATION",
            note: "Order placed (Cash on Delivery)",
            changedById: context.userId ?? null,
          },
        },
      },
      select: {
        id: true,
        orderNo: true,
        total: true,
        deliveryFee: true,
        discountTotal: true,
        subtotal: true,
      },
    });

    return order;
  });
}

export async function transitionOrderStatus(params: {
  orderId: string;
  toStatus: OrderStatus;
  changedById: string;
  note?: string;
  restoreStock?: boolean;
}) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: params.orderId },
      include: { items: true },
    });

    if (!order) {
      throw new OrderError("Order not found", 404);
    }

    const allowed = ALLOWED_ORDER_TRANSITIONS[order.orderStatus] ?? [];
    const plan = planOrderTransition({
      fromStatus: order.orderStatus,
      toStatus: params.toStatus,
      allowedTransitions: allowed,
      stockRestored: order.stockRestored,
      restoreStockRequested: Boolean(params.restoreStock),
      hasCoupon: Boolean(order.couponId),
    });

    if (!plan.ok) {
      throw new OrderError(plan.error, 400);
    }

    // Conditional atomic claim prevents double stock restore & concurrent transitions
    const claimed = await tx.order.updateMany({
      where: {
        id: order.id,
        orderStatus: order.orderStatus,
        ...(plan.shouldRestoreStock ? { stockRestored: false } : {}),
      },
      data: {
        orderStatus: params.toStatus,
        ...(plan.markPaid ? { paymentStatus: "PAID" } : {}),
        ...(plan.shouldRestoreStock ? { stockRestored: true } : {}),
      },
    });

    if (claimed.count === 0) {
      throw new OrderError(
        "Order status was updated by another request. Please refresh and try again.",
        409,
      );
    }

    if (plan.shouldRestoreStock) {
      for (const item of order.items) {
        if (!item.variantId) continue;
        await tx.productVariant.updateMany({
          where: { id: item.variantId },
          data: { stockQty: { increment: item.qty } },
        });
      }
    }

    // Release coupon usage only on CANCELLED (never on RETURNED)
    if (plan.shouldReleaseCoupon && order.couponId) {
      await tx.coupon.updateMany({
        where: { id: order.couponId, usedCount: { gt: 0 } },
        data: { usedCount: { decrement: 1 } },
      });
    }

    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        fromStatus: order.orderStatus,
        toStatus: params.toStatus,
        note: params.note?.trim() || null,
        changedById: params.changedById,
      },
    });

    const updatedOrder = await tx.order.findUniqueOrThrow({
      where: { id: order.id },
    });

    return updatedOrder;
  });
}
