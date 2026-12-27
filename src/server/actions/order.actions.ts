"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { verifyStaffApi } from "@/server/auth/guards";
import {
  OrderError,
  transitionOrderStatus,
} from "@/server/services/order.service";
import type { OrderStatus } from "@/generated/prisma/client";

const statusSchema = z.object({
  orderId: z.string().min(1),
  toStatus: z.enum([
    "PENDING_CONFIRMATION",
    "CONFIRMED",
    "PACKED",
    "DISPATCHED",
    "DELIVERED",
    "CANCELLED",
    "RETURNED",
  ]),
  note: z.string().trim().max(300).optional(),
  restoreStock: z.boolean().optional(),
});

const metaSchema = z.object({
  orderId: z.string().min(1),
  courierName: z.string().trim().max(80).optional(),
  courierTrackingId: z.string().trim().max(100).optional(),
  adminNote: z.string().trim().max(1000).optional(),
});

export async function updateOrderStatusAction(input: {
  orderId: string;
  toStatus: OrderStatus;
  note?: string;
  restoreStock?: boolean;
}) {
  const staff = await verifyStaffApi();
  if (!staff) {
    return { ok: false, error: "Unauthorized" };
  }

  const parsed = statusSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid status update payload" };
  }

  try {
    await transitionOrderStatus({
      orderId: parsed.data.orderId,
      toStatus: parsed.data.toStatus,
      changedById: staff.id,
      note: parsed.data.note,
      restoreStock: parsed.data.restoreStock,
    });

    revalidatePath(`/admin/orders/${parsed.data.orderId}`);
    revalidatePath("/admin/orders");
    revalidatePath("/admin");
    if (parsed.data.restoreStock) {
      revalidateTag("products", "max");
    }

    return { ok: true };
  } catch (err) {
    if (err instanceof OrderError) {
      return { ok: false, error: err.message };
    }
    return { ok: false, error: "Failed to update order status" };
  }
}

export async function updateOrderMetaAction(input: {
  orderId: string;
  courierName?: string;
  courierTrackingId?: string;
  adminNote?: string;
}) {
  const staff = await verifyStaffApi();
  if (!staff) {
    return { ok: false, error: "Unauthorized" };
  }

  const parsed = metaSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" };
  }

  await prisma.order.update({
    where: { id: parsed.data.orderId },
    data: {
      courierName: parsed.data.courierName || null,
      courierTrackingId: parsed.data.courierTrackingId || null,
      adminNote: parsed.data.adminNote || null,
    },
  });

  revalidatePath(`/admin/orders/${parsed.data.orderId}`);
  return { ok: true };
}
