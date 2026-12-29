export const WISHLIST_COOKIE_NAME = "stylqo_wishlist";
export const WISHLIST_MAX_AGE_SEC = 60 * 60 * 24 * 90; // 90 days
export const MAX_WISHLIST_ITEMS = 50;

// Matches Prisma cuid / alphanumeric IDs safely while rejecting arbitrary strings
const PRODUCT_ID_PATTERN = /^[a-z0-9]{10,40}$/i;

export function isValidProductId(value: unknown): value is string {
  return typeof value === "string" && PRODUCT_ID_PATTERN.test(value);
}

/**
 * Parses and sanitizes the untrusted guest wishlist cookie value.
 * - Rejects malformed JSON or non-array payloads
 * - Drops invalid product IDs
 * - Deduplicates while preserving order
 * - Caps at MAX_WISHLIST_ITEMS (50)
 */
export function parseGuestWishlistCookie(raw: string | undefined): string[] {
  if (!raw) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) return [];

  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of parsed) {
    if (!isValidProductId(item)) continue;
    if (seen.has(item)) continue;
    seen.add(item);
    result.push(item);
    if (result.length >= MAX_WISHLIST_ITEMS) break;
  }

  return result;
}

export function serializeGuestWishlistCookie(ids: readonly string[]): string {
  const unique = parseGuestWishlistCookie(JSON.stringify(ids));
  return JSON.stringify(unique);
}

export interface ToggleWishlistIdResult {
  ids: string[];
  wishlisted: boolean;
  limitReached: boolean;
}

/**
 * Adds or removes a product ID from a wishlist ID list, enforcing MAX_WISHLIST_ITEMS.
 * Newly added IDs are placed at the front.
 */
export function toggleWishlistId(
  currentIds: readonly string[],
  productId: string,
): ToggleWishlistIdResult {
  if (!isValidProductId(productId)) {
    return { ids: [...currentIds], wishlisted: false, limitReached: false };
  }

  if (currentIds.includes(productId)) {
    return {
      ids: currentIds.filter((id) => id !== productId),
      wishlisted: false,
      limitReached: false,
    };
  }

  if (currentIds.length >= MAX_WISHLIST_ITEMS) {
    return {
      ids: [...currentIds],
      wishlisted: false,
      limitReached: true,
    };
  }

  return {
    ids: [productId, ...currentIds],
    wishlisted: true,
    limitReached: false,
  };
}
