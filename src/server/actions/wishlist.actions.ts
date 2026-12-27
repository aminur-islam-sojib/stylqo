"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/server/db/prisma";
import { getCurrentUser } from "@/server/auth/guards";

export type WishlistToggleResult =
  | { ok: true; wishlisted: boolean }
  | { ok: false; reason: "UNAUTHORIZED" | "NOT_FOUND" };

export async function toggleWishlistAction(
  productId: string,
): Promise<WishlistToggleResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, reason: "UNAUTHORIZED" };
  }

  const product = await prisma.product.findFirst({
    where: { id: productId, status: "ACTIVE" },
    select: { id: true },
  });
  if (!product) {
    return { ok: false, reason: "NOT_FOUND" };
  }

  const existing = await prisma.wishlistItem.findUnique({
    where: {
      userId_productId: { userId: user.id, productId: product.id },
    },
    select: { id: true },
  });

  if (existing) {
    await prisma.wishlistItem.delete({ where: { id: existing.id } });
    revalidatePath("/wishlist");
    return { ok: true, wishlisted: false };
  }

  await prisma.wishlistItem.create({
    data: { userId: user.id, productId: product.id },
  });
  revalidatePath("/wishlist");
  return { ok: true, wishlisted: true };
}
