export interface VariantStockPlanInput {
  submittedStockQty: number;
  expectedStockQty?: number;
}

export type VariantStockPlan =
  | { ok: true; mode: "skip" }
  | { ok: true; mode: "conditional"; expectedStockQty: number; nextStockQty: number }
  | { ok: false; error: string };

/**
 * Decides how an existing variant's stock should be updated during product save:
 * - If expectedStockQty is omitted, never overwrite stockQty (preserves live order decrements).
 * - If submitted === expected, skip writing stockQty (avoids clobbering concurrent orders).
 * - If submitted !== expected, perform a conditional update requiring stockQty === expectedStockQty.
 */
export function planVariantStockUpdate(
  input: VariantStockPlanInput,
): VariantStockPlan {
  if (input.expectedStockQty === undefined) {
    return { ok: true, mode: "skip" };
  }
  if (!Number.isInteger(input.submittedStockQty) || input.submittedStockQty < 0) {
    return { ok: false, error: "Stock quantity must be a non-negative integer" };
  }
  if (input.submittedStockQty === input.expectedStockQty) {
    return { ok: true, mode: "skip" };
  }
  return {
    ok: true,
    mode: "conditional",
    expectedStockQty: input.expectedStockQty,
    nextStockQty: input.submittedStockQty,
  };
}

/**
 * Ensures every submitted variant ID belongs to the target product.
 */
export function assertVariantsBelongToProduct(
  submittedIds: readonly string[],
  existingProductVariantIds: ReadonlySet<string>,
): { ok: true } | { ok: false; invalidId: string } {
  for (const id of submittedIds) {
    if (!existingProductVariantIds.has(id)) {
      return { ok: false, invalidId: id };
    }
  }
  return { ok: true };
}
