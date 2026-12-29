import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_CART_LINES,
  MAX_QTY_PER_VARIANT,
  mergeAndValidateCartItems,
} from "../src/lib/order-rules";

test("merges duplicate variant IDs within the per-variant limit", () => {
  const result = mergeAndValidateCartItems([
    { variantId: "v1", qty: 5 },
    { variantId: "v2", qty: 3 },
    { variantId: "v1", qty: 15 },
  ]);

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.qtyByVariant.get("v1"), MAX_QTY_PER_VARIANT);
    assert.equal(result.qtyByVariant.get("v2"), 3);
  }
});

test("rejects duplicate variant IDs whose merged quantity exceeds MAX_QTY_PER_VARIANT", () => {
  const result = mergeAndValidateCartItems([
    { variantId: "v1", qty: 12 },
    { variantId: "v1", qty: 9 },
  ]);

  assert.equal(result.ok, false);
});

test("rejects empty carts", () => {
  const result = mergeAndValidateCartItems([]);
  assert.equal(result.ok, false);
});

test("rejects carts with more than MAX_CART_LINES items", () => {
  const items = Array.from({ length: MAX_CART_LINES + 1 }, (_, i) => ({
    variantId: `v${i}`,
    qty: 1,
  }));
  const result = mergeAndValidateCartItems(items);
  assert.equal(result.ok, false);
});

test("rejects non-integer or non-positive quantities", () => {
  assert.equal(
    mergeAndValidateCartItems([{ variantId: "v1", qty: 0 }]).ok,
    false,
  );
  assert.equal(
    mergeAndValidateCartItems([{ variantId: "v1", qty: 1.5 }]).ok,
    false,
  );
});
