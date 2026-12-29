export const MAX_QTY_PER_VARIANT = 20;
export const MAX_CART_LINES = 30;

export interface CartLineInput {
  variantId: string;
  qty: number;
}

export type MergeCartResult =
  | { ok: true; qtyByVariant: Map<string, number> }
  | { ok: false; error: string };

/**
 * Merges duplicate variant IDs and enforces both the max cart line cap
 * and the max quantity per variant AFTER merging duplicates.
 */
export function mergeAndValidateCartItems(
  items: readonly CartLineInput[],
): MergeCartResult {
  if (items.length === 0) {
    return { ok: false, error: "Your cart is empty" };
  }

  if (items.length > MAX_CART_LINES) {
    return {
      ok: false,
      error: `You can order at most ${MAX_CART_LINES} items per order`,
    };
  }

  const qtyByVariant = new Map<string, number>();

  for (const item of items) {
    const variantId = item.variantId.trim();
    if (!variantId) {
      return { ok: false, error: "Product variant is required" };
    }
    if (!Number.isInteger(item.qty) || item.qty < 1) {
      return { ok: false, error: "Quantity must be a positive whole number" };
    }

    const merged = (qtyByVariant.get(variantId) ?? 0) + item.qty;
    if (merged > MAX_QTY_PER_VARIANT) {
      return {
        ok: false,
        error: `You can order at most ${MAX_QTY_PER_VARIANT} of the same item per order`,
      };
    }

    qtyByVariant.set(variantId, merged);
  }

  if (qtyByVariant.size === 0) {
    return { ok: false, error: "Your cart is empty" };
  }

  return { ok: true, qtyByVariant };
}

export interface OrderTransitionPlanInput {
  fromStatus: string;
  toStatus: string;
  allowedTransitions: readonly string[];
  stockRestored: boolean;
  restoreStockRequested: boolean;
  hasCoupon: boolean;
}

export type OrderTransitionPlan =
  | {
      ok: true;
      shouldRestoreStock: boolean;
      shouldReleaseCoupon: boolean;
      markPaid: boolean;
    }
  | { ok: false; error: string };

/**
 * Computes side effects for an order status transition:
 * - Stock is restored only on CANCELLED/RETURNED when requested and not yet restored.
 * - Coupon usage is released only on CANCELLED (never on RETURNED).
 */
export function planOrderTransition(
  input: OrderTransitionPlanInput,
): OrderTransitionPlan {
  if (!input.allowedTransitions.includes(input.toStatus)) {
    return {
      ok: false,
      error: `Cannot move order from ${input.fromStatus} to ${input.toStatus}`,
    };
  }

  const shouldRestoreStock =
    input.restoreStockRequested &&
    (input.toStatus === "CANCELLED" || input.toStatus === "RETURNED") &&
    !input.stockRestored;

  const shouldReleaseCoupon =
    input.toStatus === "CANCELLED" && input.hasCoupon;

  const markPaid = input.toStatus === "DELIVERED";

  return {
    ok: true,
    shouldRestoreStock,
    shouldReleaseCoupon,
    markPaid,
  };
}

