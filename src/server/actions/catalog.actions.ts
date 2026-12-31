"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { verifyStaffApi } from "@/server/auth/guards";
import { slugify } from "@/lib/format";
import { deleteStoredImage } from "@/server/adapters/storage.adapter";

const categorySchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Name is required").max(80),
  slug: z.string().trim().max(100).optional(),
  description: z.string().trim().max(300).optional(),
  imageKey: z
    .string()
    .trim()
    .regex(
      /^categories\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(?:jpg|png|webp)$/i,
      "Invalid category image key",
    )
    .nullable()
    .optional(),
  parentId: z.string().nullable().optional(),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

const collectionSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Name is required").max(80),
  slug: z.string().trim().max(100).optional(),
  description: z.string().trim().max(300).optional(),
  bannerKey: z
    .string()
    .trim()
    .regex(
      /^collections\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(?:jpg|png|webp)$/i,
      "Invalid collection banner key",
    )
    .nullable()
    .optional(),
  sortOrder: z.number().int().min(0).default(0),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export async function saveCategoryAction(raw: z.infer<typeof categorySchema>) {
  const staff = await verifyStaffApi();
  if (!staff) return { ok: false, error: "Unauthorized" };

  const parsed = categorySchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid category",
    };
  }

  const data = parsed.data;
  const slug = slugify(data.slug || data.name);

  if (data.id && data.parentId === data.id) {
    return { ok: false, error: "A category cannot be its own parent" };
  }

  try {
    const payload = {
      name: data.name,
      slug,
      description: data.description || null,
      imageKey: data.imageKey || null,
      parentId: data.parentId || null,
      sortOrder: data.sortOrder,
      isActive: data.isActive,
    };

    if (data.id) {
      const prev = await prisma.category.findUnique({
        where: { id: data.id },
        select: { imageKey: true },
      });
      await prisma.category.update({ where: { id: data.id }, data: payload });
      if (prev?.imageKey && prev.imageKey !== payload.imageKey) {
        await deleteStoredImage(prev.imageKey).catch(() => undefined);
      }
    } else {
      await prisma.category.create({ data: payload });
    }

    revalidateTag("categories", "max");
    revalidateTag("products", "max");
    revalidatePath("/admin/categories");
    return { ok: true };
  } catch {
    return { ok: false, error: "Category slug must be unique" };
  }
}

export async function deleteCategoryAction(id: string) {
  const staff = await verifyStaffApi();
  if (!staff) return { ok: false, error: "Unauthorized" };

  try {
    const deleted = await prisma.category.delete({
      where: { id },
      select: { imageKey: true },
    });
    if (deleted.imageKey) {
      await deleteStoredImage(deleted.imageKey).catch(() => undefined);
    }
    revalidateTag("categories", "max");
    revalidateTag("products", "max");
    revalidatePath("/admin/categories");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not delete category." };
  }
}

export async function saveCollectionAction(
  raw: z.infer<typeof collectionSchema>,
) {
  const staff = await verifyStaffApi();
  if (!staff) return { ok: false, error: "Unauthorized" };

  const parsed = collectionSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid collection",
    };
  }

  const data = parsed.data;
  const slug = slugify(data.slug || data.name);

  try {
    const payload = {
      name: data.name,
      slug,
      description: data.description || null,
      bannerKey: data.bannerKey || null,
      sortOrder: data.sortOrder,
      isFeatured: data.isFeatured,
      isActive: data.isActive,
    };

    if (data.id) {
      const prev = await prisma.collection.findUnique({
        where: { id: data.id },
        select: { bannerKey: true },
      });
      await prisma.collection.update({ where: { id: data.id }, data: payload });
      if (prev?.bannerKey && prev.bannerKey !== payload.bannerKey) {
        await deleteStoredImage(prev.bannerKey).catch(() => undefined);
      }
    } else {
      await prisma.collection.create({ data: payload });
    }

    revalidateTag("collections", "max");
    revalidateTag("products", "max");
    revalidatePath("/admin/collections");
    return { ok: true };
  } catch {
    return { ok: false, error: "Collection slug must be unique" };
  }
}

export async function deleteCollectionAction(id: string) {
  const staff = await verifyStaffApi();
  if (!staff) return { ok: false, error: "Unauthorized" };

  try {
    const deleted = await prisma.collection.delete({
      where: { id },
      select: { bannerKey: true },
    });
    if (deleted.bannerKey) {
      await deleteStoredImage(deleted.bannerKey).catch(() => undefined);
    }
    revalidateTag("collections", "max");
    revalidateTag("products", "max");
    revalidatePath("/admin/collections");
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not delete collection." };
  }
}
