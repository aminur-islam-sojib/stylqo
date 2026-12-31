"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { verifyStaffApi } from "@/server/auth/guards";
import { deleteStoredImage } from "@/server/adapters/storage.adapter";

const HERO_IMAGE_KEY_PATTERN =
  /^hero\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(?:jpg|png|webp)$/i;

const safeHrefSchema = z
  .string()
  .trim()
  .min(1, "Link is required")
  .max(200)
  .refine((value) => {
    if (value.startsWith("/") && !value.startsWith("//")) return true;
    try {
      const parsed = new URL(value);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  }, "Link must be a relative path (e.g. /shop) or http(s) URL");

const heroSlideSchema = z.object({
  id: z.string().optional(),
  eyebrow: z.string().trim().min(2, "Eyebrow is required").max(60),
  title: z.string().trim().min(2, "Title is required").max(120),
  description: z.string().trim().min(2, "Description is required").max(280),
  outfitName: z.string().trim().min(2, "Image alt / outfit name is required").max(80),
  imageKey: z
    .string()
    .trim()
    .regex(HERO_IMAGE_KEY_PATTERN, "Upload a valid hero image"),
  primaryLabel: z.string().trim().min(1, "Primary button label is required").max(40),
  primaryHref: safeHrefSchema,
  secondaryLabel: z.string().trim().max(40).optional().or(z.literal("")),
  secondaryHref: safeHrefSchema.optional().or(z.literal("")),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export async function saveHeroSlideAction(
  raw: z.infer<typeof heroSlideSchema>,
) {
  const staff = await verifyStaffApi();
  if (!staff) return { ok: false, error: "Unauthorized" };

  const parsed = heroSlideSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid hero slide",
    };
  }

  const data = parsed.data;
  const payload = {
    eyebrow: data.eyebrow,
    title: data.title,
    description: data.description,
    outfitName: data.outfitName,
    imageKey: data.imageKey,
    primaryLabel: data.primaryLabel,
    primaryHref: data.primaryHref,
    secondaryLabel: data.secondaryLabel || null,
    secondaryHref: data.secondaryHref || null,
    sortOrder: data.sortOrder,
    isActive: data.isActive,
  };

  try {
    if (data.id) {
      const prev = await prisma.heroSlide.findUnique({
        where: { id: data.id },
        select: { imageKey: true },
      });
      await prisma.heroSlide.update({ where: { id: data.id }, data: payload });
      if (prev?.imageKey && prev.imageKey !== payload.imageKey) {
        await deleteStoredImage(prev.imageKey).catch(() => undefined);
      }
    } else {
      await prisma.heroSlide.create({ data: payload });
    }

    revalidateTag("hero-slides", "max");
    revalidatePath("/");
    revalidatePath("/admin/hero");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not save hero slide." };
  }
}

export async function deleteHeroSlideAction(id: string) {
  const staff = await verifyStaffApi();
  if (!staff) return { ok: false, error: "Unauthorized" };

  try {
    const deleted = await prisma.heroSlide.delete({
      where: { id },
      select: { imageKey: true },
    });
    if (deleted.imageKey) {
      await deleteStoredImage(deleted.imageKey).catch(() => undefined);
    }
    revalidateTag("hero-slides", "max");
    revalidatePath("/");
    revalidatePath("/admin/hero");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not delete hero slide." };
  }
}
