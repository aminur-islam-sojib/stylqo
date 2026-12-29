"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/server/db/prisma";
import { getCurrentUser } from "@/server/auth/guards";
import {
  isValidProductId,
  toggleWishlistId,
} from "@/lib/wishlist-cookie";
import {
  getActiveGuestWishlistIds,
  getWishlistIds,
  writeGuestWishlistCookieIds,
} from "@/server/services/wishlist.service";

export type WishlistToggleResult =
  | { ok: true; wishlisted: boolean; ids: string[] }
  | { ok: false; reason: "NOT_FOUND" | "LIMIT_REACHED" };

export async function toggleWishlistAction(
  productId: string,
): Promise<WishlistToggleResult> {
  if (!isValidProductId(productId)) {
    return { ok: false, reason: "NOT_FOUND" };
  }

  const product = await prisma.product.findFirst({
    where: { id: productId, status: "ACTIVE" },
    select: { id: true },
  });
  if (!product) {
    return { ok: false, reason: "NOT_FOUND" };
  }

  const user = await getCurrentUser();

  if (user) {
    const existing = await prisma.wishlistItem.findUnique({
      where: {
        userId_productId: { userId: user.id, productId: product.id },
      },
      select: { id: true },
    });

    if (existing) {
      await prisma.wishlistItem.delete({ where: { id: existing.id } });
      const ids = await getWishlistIds();
      revalidatePath("/wishlist");
      return { ok: true, wishlisted: false, ids };
    }

    await prisma.wishlistItem.create({
      data: { userId: user.id, productId: product.id },
    });
    const ids = await getWishlistIds();
    revalidatePath("/wishlist");
    return { ok: true, wishlisted: true, ids };
  }

  // Guest wishlist stored in validated HttpOnly cookie
  const currentIds = await getActiveGuestWishlistIds();
  const next = toggleWishlistId(currentIds, product.id);
  if (next.limitReached) {
    return { ok: false, reason: "LIMIT_REACHED" };
  }

  await writeGuestWishlistCookieIds(next.ids);
  revalidatePath("/wishlist");
  return { ok: true, wishlisted: next.wishlisted, ids: next.ids };
}
