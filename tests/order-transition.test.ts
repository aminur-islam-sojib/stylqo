import assert from "node:assert/strict";
import test from "node:test";
import { planOrderTransition } from "../src/lib/order-rules";
import {
  calculateQualifiesFreeShipping,
  matchesExpectedShippingZone,
} from "../src/lib/shipping-zone";

test("restores stock and releases coupon on CANCELLED when not yet restored", () => {
  const plan = planOrderTransition({
    fromStatus: "CONFIRMED",
    toStatus: "CANCELLED",
    allowedTransitions: ["PACKED", "CANCELLED"],
    stockRestored: false,
    restoreStockRequested: true,
    hasCoupon: true,
  });

  assert.deepEqual(plan, {
    ok: true,
    shouldRestoreStock: true,
    shouldReleaseCoupon: true,
    markPaid: false,
  });
});

test("does not restore stock twice when stockRestored is already true", () => {
  const plan = planOrderTransition({
    fromStatus: "CONFIRMED",
    toStatus: "CANCELLED",
    allowedTransitions: ["PACKED", "CANCELLED"],
    stockRestored: true,
    restoreStockRequested: true,
    hasCoupon: false,
  });

  assert.deepEqual(plan, {
    ok: true,
    shouldRestoreStock: false,
    shouldReleaseCoupon: false,
    markPaid: false,
  });
});

test("does not release coupon on RETURNED", () => {
  const plan = planOrderTransition({
    fromStatus: "DELIVERED",
    toStatus: "RETURNED",
    allowedTransitions: ["RETURNED"],
    stockRestored: false,
    restoreStockRequested: true,
    hasCoupon: true,
  });

  assert.deepEqual(plan, {
    ok: true,
    shouldRestoreStock: true,
    shouldReleaseCoupon: false,
    markPaid: false,
  });
});

test("rejects disallowed status transitions", () => {
  const plan = planOrderTransition({
    fromStatus: "CANCELLED",
    toStatus: "CONFIRMED",
    allowedTransitions: [],
    stockRestored: true,
    restoreStockRequested: false,
    hasCoupon: false,
  });

  assert.equal(plan.ok, false);
});

test("validates district/area against expected shipping zone", () => {
  assert.equal(
    matchesExpectedShippingZone({
      zoneName: "Inside Dhaka",
      district: "Dhaka",
      areaType: "thana",
    }),
    true,
  );
  assert.equal(
    matchesExpectedShippingZone({
      zoneName: "Inside Dhaka",
      district: "Sylhet",
      areaType: null,
    }),
    false,
  );
  assert.equal(
    matchesExpectedShippingZone({
      zoneName: "Dhaka Sub-urban",
      district: "Gazipur",
      areaType: "upazila",
    }),
    true,
  );
});

test("calculates free shipping threshold after coupon discount", () => {
  assert.equal(
    calculateQualifiesFreeShipping({
      subtotal: 3200,
      discountTotal: 500,
      freeShippingMin: 3000,
    }),
    false,
  );
  assert.equal(
    calculateQualifiesFreeShipping({
      subtotal: 3500,
      discountTotal: 500,
      freeShippingMin: 3000,
    }),
    true,
  );
});
