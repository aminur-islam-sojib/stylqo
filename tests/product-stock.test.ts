import assert from "node:assert/strict";
import test from "node:test";
import {
  assertVariantsBelongToProduct,
  planVariantStockUpdate,
} from "../src/lib/product-stock";

test("skips stockQty write when expectedStockQty is omitted", () => {
  const plan = planVariantStockUpdate({ submittedStockQty: 50 });
  assert.deepEqual(plan, { ok: true, mode: "skip" });
});

test("skips stockQty write when submitted stock matches expected stock", () => {
  const plan = planVariantStockUpdate({
    submittedStockQty: 10,
    expectedStockQty: 10,
  });
  assert.deepEqual(plan, { ok: true, mode: "skip" });
});

test("uses conditional stockQty update when admin changes stock", () => {
  const plan = planVariantStockUpdate({
    submittedStockQty: 25,
    expectedStockQty: 10,
  });
  assert.deepEqual(plan, {
    ok: true,
    mode: "conditional",
    expectedStockQty: 10,
    nextStockQty: 25,
  });
});

test("rejects negative or non-integer submitted stock", () => {
  assert.equal(
    planVariantStockUpdate({ submittedStockQty: -1, expectedStockQty: 5 }).ok,
    false,
  );
  assert.equal(
    planVariantStockUpdate({ submittedStockQty: 2.5, expectedStockQty: 5 }).ok,
    false,
  );
});

test("verifies variant IDs belong to the target product", () => {
  const existing = new Set(["v1", "v2"]);
  assert.deepEqual(assertVariantsBelongToProduct(["v1", "v2"], existing), {
    ok: true,
  });
  assert.deepEqual(assertVariantsBelongToProduct(["v1", "other"], existing), {
    ok: false,
    invalidId: "other",
  });
});
