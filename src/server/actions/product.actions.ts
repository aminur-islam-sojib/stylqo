"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/server/db/prisma";
import { verifyStaffApi } from "@/server/auth/guards";
import { slugify } from "@/lib/format";
import {
  productSaveSchema,
  type ProductSaveInput,
} from "@/lib/validators/product.schema";

export async function saveProductAction(rawInput: ProductSaveInput) {
  const staff = await verifyStaffApi();
  if (!staff) {
    return { ok: false, error: "Unauthorized" };
  }

  const parsed = productSaveSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid product data",
    };
  }

  const data = parsed.data;
  const slug = slugify(data.slug || data.name);

  try {
    const product = await prisma.$transaction(async (tx) => {
      // 1. Create or update Product core fields
      const baseFields = {
        name: data.name,
        slug,
        shortDesc: data.shortDesc || null,
        description: data.description || null,
        fabric: data.fabric || null,
        fitType: data.fitType || null,
        careNotes: data.careNotes || null,
        basePrice: data.basePrice,
        compareAtPrice: data.compareAtPrice ?? null,
        status: data.status,
        isFeatured: data.isFeatured,
        categoryId: data.categoryId || null,
      };

      const saved = data.id
        ? await tx.product.update({
            where: { id: data.id },
            data: baseFields,
            select: { id: true, slug: true },
          })
        : await tx.product.create({
            data: baseFields,
            select: { id: true, slug: true },
          });

      // 2. Sync ProductCollection join rows
      await tx.productCollection.deleteMany({
        where: { productId: saved.id },
      });
      if (data.collectionIds.length > 0) {
        await tx.productCollection.createMany({
          data: data.collectionIds.map((collectionId) => ({
            productId: saved.id,
            collectionId,
          })),
          skipDuplicates: true,
        });
      }

      // 3. Upsert variants & soft-deactivate removed ones
      const existingVariants = await tx.productVariant.findMany({
        where: { productId: saved.id },
        select: { id: true },
      });
      const keptIds = new Set<string>();

      for (const v of data.variants) {
        if (v.id) {
          await tx.productVariant.update({
            where: { id: v.id },
            data: {
              sku: v.sku.toUpperCase(),
              size: v.size,
              color: v.color,
              colorHex: v.colorHex || null,
              priceOverride: v.priceOverride ?? null,
              stockQty: v.stockQty,
              isActive: true,
            },
          });
          keptIds.add(v.id);
        } else {
          const created = await tx.productVariant.create({
            data: {
              productId: saved.id,
              sku: v.sku.toUpperCase(),
              size: v.size,
              color: v.color,
              colorHex: v.colorHex || null,
              priceOverride: v.priceOverride ?? null,
              stockQty: v.stockQty,
              isActive: true,
            },
            select: { id: true },
          });
          keptIds.add(created.id);
        }
      }

      const removedIds = existingVariants
        .map((v) => v.id)
        .filter((id) => !keptIds.has(id));

      if (removedIds.length > 0) {
        await tx.productVariant.updateMany({
          where: { id: { in: removedIds } },
          data: { isActive: false },
        });
      }

      // 4. Replace ProductImage rows in order
      await tx.productImage.deleteMany({ where: { productId: saved.id } });
      if (data.images.length > 0) {
        const hasPrimary = data.images.some((i) => i.isPrimary);
        await tx.productImage.createMany({
          data: data.images.map((img, idx) => ({
            productId: saved.id,
            objectKey: img.objectKey,
            altText: img.altText || null,
            colorTag: img.colorTag || null,
            sortOrder: idx,
            isPrimary: hasPrimary ? img.isPrimary : idx === 0,
          })),
        });
      }

      return saved;
    });

    revalidateTag("products", "max");
    revalidateTag("collections", "max");
    revalidateTag(`product-${product.slug}`, "max");
    revalidatePath("/admin/products");
    revalidatePath(`/admin/products/${product.id}`);

    return { ok: true, id: product.id };
  } catch (err) {
    console.error("saveProductAction error:", err);
    return {
      ok: false,
      error:
        "Could not save product. Ensure slug, SKU, and size/color pairs are unique.",
    };
  }
}
