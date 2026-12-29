import "server-only";
import { cookies } from "next/headers";
import { prisma } from "@/server/db/prisma";
import { getCurrentUser } from "@/server/auth/guards";
import {
  parseGuestWishlistCookie,
  serializeGuestWishlistCookie,
  WISHLIST_COOKIE_NAME,
  WISHLIST_MAX_AGE_SEC,
} from "@/lib/wishlist-cookie";

export async function readGuestWishlistCookieIds(): Promise<string[]> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(WISHLIST_COOKIE_NAME)?.value;
  return parseGuestWishlistCookie(raw);
}

export async function writeGuestWishlistCookieIds(
  ids: readonly string[],
): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(WISHLIST_COOKIE_NAME, serializeGuestWishlistCookie(ids), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: WISHLIST_MAX_AGE_SEC,
  });
}

export async function clearGuestWishlistCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(WISHLIST_COOKIE_NAME);
}

async function filterActiveProductIds(ids: readonly string[]): Promise<string[]> {
  if (ids.length === 0) return [];
  const activeProducts = await prisma.product.findMany({
    where: {
      id: { in: [...ids] },
      status: "ACTIVE",
    },
    select: { id: true },
  });
  const activeSet = new Set(activeProducts.map((p) => p.id));
  return ids.filter((id) => activeSet.has(id));
}

/**
 * Single server helper returning active wishlisted product IDs for either:
 * - Signed-in users (from database)
 * - Guests (from validated HttpOnly cookie, filtered to ACTIVE products)
 */
export async function getWishlistIds(): Promise<string[]> {
  const user = await getCurrentUser();

  if (user) {
    const items = await prisma.wishlistItem.findMany({
      where: {
        userId: user.id,
        product: { status: "ACTIVE" },
      },
      orderBy: { createdAt: "desc" },
      select: { productId: true },
    });
    return items.map((item) => item.productId);
  }

  const rawIds = await readGuestWishlistCookieIds();
  return filterActiveProductIds(rawIds);
}

/**
 * Returns active guest wishlist IDs filtered against the database.
 * Used when toggling as a guest so stale/archived IDs don't consume the 50-item cap.
 */
export async function getActiveGuestWishlistIds(): Promise<string[]> {
  const rawIds = await readGuestWishlistCookieIds();
  return filterActiveProductIds(rawIds);
}

/**
 * Merges the guest wishlist cookie into a signed-in user's DB wishlist
 * (skipping duplicates and missing/inactive products), then clears the cookie.
 */
export async function mergeGuestWishlistIntoUser(
  userId: string,
): Promise<void> {
  const rawIds = await readGuestWishlistCookieIds();
  if (rawIds.length === 0) return;

  const activeIds = await filterActiveProductIds(rawIds);
  if (activeIds.length > 0) {
    await prisma.wishlistItem.createMany({
      data: activeIds.map((productId) => ({ userId, productId })),
      skipDuplicates: true,
    });
  }

  await clearGuestWishlistCookie();
}
