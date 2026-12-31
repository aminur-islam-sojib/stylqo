export const SUBURBAN_DISTRICTS = new Set([
  "gazipur",
  "narayanganj",
  "manikganj",
  "munshiganj",
  "narsingdi",
]);

export type ShippingZoneKeyword = "inside" | "sub" | "outside";

export function resolveExpectedZoneKeyword(params: {
  district: string;
  areaType?: "thana" | "upazila" | null;
}): ShippingZoneKeyword {
  const normalizedDistrict = params.district.trim().toLowerCase();
  if (normalizedDistrict === "dhaka") {
    return params.areaType === "upazila" ? "sub" : "inside";
  }
  if (SUBURBAN_DISTRICTS.has(normalizedDistrict)) {
    return "sub";
  }
  return "outside";
}

export function matchesExpectedShippingZone(params: {
  zoneName: string;
  zoneCode?: ShippingZoneKeyword | null;
  district: string;
  areaType?: "thana" | "upazila" | null;
}): boolean {
  const expected = resolveExpectedZoneKeyword(params);
  if (params.zoneCode) {
    return params.zoneCode === expected;
  }
  return params.zoneName.toLowerCase().includes(expected);
}

/**
 * Shared free-shipping calculation: applies threshold AFTER coupon discount.
 */
export function calculateQualifiesFreeShipping(params: {
  subtotal: number;
  discountTotal: number;
  freeShippingMin: number | null | undefined;
}): boolean {
  if (
    params.freeShippingMin === null ||
    params.freeShippingMin === undefined ||
    params.freeShippingMin <= 0
  ) {
    return false;
  }
  const afterDiscount = Math.max(0, params.subtotal - params.discountTotal);
  return afterDiscount >= params.freeShippingMin;
}
