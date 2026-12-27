"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { getCurrentUser, verifyStaffApi } from "@/server/auth/guards";

const shippingZoneSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2).max(60),
  fee: z.number().int().min(0),
  estimatedDays: z.string().trim().max(40).optional(),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

const couponSchema = z.object({
  code: z.string().trim().min(2).max(32),
  discountType: z.enum(["PERCENTAGE", "FIXED"]),
  discountValue: z.number().int().min(1),
  minOrderAmount: z.number().int().min(0).nullable().optional(),
  maxDiscount: z.number().int().min(0).nullable().optional(),
  usageLimit: z.number().int().min(1).nullable().optional(),
  expiresAt: z.string().optional(),
});

const storeSettingsSchema = z.object({
  storeName: z.string().trim().min(1).max(60),
  tagline: z.string().trim().max(160).optional(),
  supportPhone: z.string().trim().max(20).optional(),
  whatsappNumber: z.string().trim().max(20).optional(),
  supportEmail: z.string().trim().email().optional().or(z.literal("")),
  announcementBar: z.string().trim().max(160).optional(),
  facebookUrl: z.string().trim().url().optional().or(z.literal("")),
  instagramUrl: z.string().trim().url().optional().or(z.literal("")),
  metaPixelId: z.string().trim().max(40).optional(),
  gaMeasurementId: z.string().trim().max(40).optional(),
  freeShippingMin: z.number().int().min(0).nullable().optional(),
});

export async function saveShippingZoneAction(
  raw: z.infer<typeof shippingZoneSchema>,
) {
  const staff = await verifyStaffApi();
  if (!staff) return { ok: false, error: "Unauthorized" };

  const parsed = shippingZoneSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid shipping zone",
    };
  }

  const data = parsed.data;
  try {
    const payload = {
      name: data.name,
      fee: data.fee,
      estimatedDays: data.estimatedDays || null,
      sortOrder: data.sortOrder,
      isActive: data.isActive,
    };
    if (data.id) {
      await prisma.shippingZone.update({
        where: { id: data.id },
        data: payload,
      });
    } else {
      await prisma.shippingZone.create({ data: payload });
    }
    revalidatePath("/admin/shipping");
    revalidatePath("/checkout");
    return { ok: true };
  } catch {
    return { ok: false, error: "Zone name must be unique" };
  }
}

export async function createCouponAction(raw: z.infer<typeof couponSchema>) {
  const staff = await verifyStaffApi();
  if (!staff) return { ok: false, error: "Unauthorized" };

  const parsed = couponSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid coupon",
    };
  }

  const data = parsed.data;
  if (data.discountType === "PERCENTAGE" && data.discountValue > 100) {
    return { ok: false, error: "Percentage cannot exceed 100%" };
  }

  try {
    await prisma.coupon.create({
      data: {
        code: data.code.toUpperCase(),
        discountType: data.discountType,
        discountValue: data.discountValue,
        minOrderAmount: data.minOrderAmount ?? null,
        maxDiscount: data.maxDiscount ?? null,
        usageLimit: data.usageLimit ?? null,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        isActive: true,
      },
    });
    revalidatePath("/admin/coupons");
    return { ok: true };
  } catch {
    return { ok: false, error: "Coupon code already exists" };
  }
}

export async function toggleCouponAction(id: string, isActive: boolean) {
  const staff = await verifyStaffApi();
  if (!staff) return { ok: false, error: "Unauthorized" };

  await prisma.coupon.update({ where: { id }, data: { isActive } });
  revalidatePath("/admin/coupons");
  return { ok: true };
}

export async function saveStoreSettingsAction(
  raw: z.infer<typeof storeSettingsSchema>,
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return { ok: false, error: "Admin access required" };
  }

  const parsed = storeSettingsSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid settings",
    };
  }

  const d = parsed.data;
  await prisma.storeSetting.upsert({
    where: { id: "default" },
    update: {
      storeName: d.storeName,
      tagline: d.tagline || null,
      supportPhone: d.supportPhone || null,
      whatsappNumber: d.whatsappNumber || null,
      supportEmail: d.supportEmail || null,
      announcementBar: d.announcementBar || null,
      facebookUrl: d.facebookUrl || null,
      instagramUrl: d.instagramUrl || null,
      metaPixelId: d.metaPixelId || null,
      gaMeasurementId: d.gaMeasurementId || null,
      freeShippingMin: d.freeShippingMin ?? null,
    },
    create: {
      id: "default",
      storeName: d.storeName,
      tagline: d.tagline || null,
      supportPhone: d.supportPhone || null,
      whatsappNumber: d.whatsappNumber || null,
      supportEmail: d.supportEmail || null,
      announcementBar: d.announcementBar || null,
      facebookUrl: d.facebookUrl || null,
      instagramUrl: d.instagramUrl || null,
      metaPixelId: d.metaPixelId || null,
      gaMeasurementId: d.gaMeasurementId || null,
      freeShippingMin: d.freeShippingMin ?? null,
    },
  });

  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
  return { ok: true };
}
