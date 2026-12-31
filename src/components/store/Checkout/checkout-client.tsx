"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Banknote,
  ChevronDown,
  Loader2,
  Lock,
  ShieldCheck,
  X,
} from "lucide-react";
import { useCartStore } from "@/store/cart.store";
import { cn } from "@/lib/utils";
import { getMediaUrl } from "@/lib/format";
import {
  calculateQualifiesFreeShipping,
  resolveExpectedZoneKeyword,
} from "@/lib/shipping-zone";

export interface ShippingZoneOption {
  id: string;
  name: string;
  fee: number;
  estimatedDays: string | null;
}

export interface GeoDistrictOption {
  name: string;
  division: string;
}

interface GeoAreaOption {
  name: string;
  type: "thana" | "upazila";
}

const EMPTY_GEO_AREAS: GeoAreaOption[] = [];

interface LoadedAreas {
  district: string;
  areas: GeoAreaOption[];
  error: string | null;
}

interface AppliedCoupon {
  code: string;
  discount: number;
}

function formatBDT(amount: number): string {
  return `৳${Math.round(amount).toLocaleString("en-BD")}`;
}

function StepBadge({ number, active }: { number: number; active?: boolean }) {
  return (
    <span
      className={cn(
        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors",
        active ? "bg-espresso text-white" : "bg-espresso/90 text-white",
      )}
    >
      {number}
    </span>
  );
}

const inputCls =
  "w-full rounded-lg border border-border bg-white px-3.5 py-2.5 text-sm text-espresso placeholder:text-taupe/60 outline-none transition focus:border-espresso focus:ring-2 focus:ring-espresso/10";
const labelCls = "mb-1.5 block text-xs font-medium text-espresso";

export function CheckoutClient({
  shippingZones,
  freeShippingMin,
  districts,
  initialCustomer,
}: {
  shippingZones: ShippingZoneOption[];
  freeShippingMin: number;
  districts: GeoDistrictOption[];
  initialCustomer?: {
    name: string;
    phone: string;
    email: string;
  };
}) {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clearCart);

  // Accordion state — Step 1 open by default like reference
  const [openStep, setOpenStep] = useState<1 | 2 | 3>(1);

  // Step 1 fields
  const [fullName, setFullName] = useState(initialCustomer?.name ?? "");
  const [phone, setPhone] = useState(initialCustomer?.phone ?? "");
  const [altPhone, setAltPhone] = useState("");
  const [district, setDistrict] = useState("Dhaka");
  const [area, setArea] = useState("");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState(initialCustomer?.email ?? "");
  const [note, setNote] = useState("");
  const [website, setWebsite] = useState(""); // honeypot

  // Geo areas loaded lazily per selected district
  const [loadedAreas, setLoadedAreas] = useState<LoadedAreas | null>(null);
  const areas =
    loadedAreas?.district === district ? loadedAreas.areas : EMPTY_GEO_AREAS;
  const areasLoading = Boolean(district && loadedAreas?.district !== district);
  const areasError =
    loadedAreas?.district === district ? loadedAreas.error : null;

  // Step 2: Shipping zone
  const [manualZoneId, setManualZoneId] = useState<string | null>(null);

  // Coupon
  const [couponInput, setCouponInput] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(
    null,
  );

  // Submit state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.qty, 0),
    [items],
  );

  const selectedZone = useMemo(() => {
    const manualZone = shippingZones.find((zone) => zone.id === manualZoneId);
    if (manualZone) return manualZone;

    const matchedArea = areas.find(
      (candidate) => candidate.name.toLowerCase() === area.trim().toLowerCase(),
    );
    const targetName = resolveExpectedZoneKeyword({
      district,
      areaType: matchedArea?.type ?? null,
    });

    return (
      shippingZones.find((zone) =>
        zone.name.toLowerCase().includes(targetName),
      ) ?? shippingZones[0]
    );
  }, [area, areas, district, manualZoneId, shippingZones]);

  const discount = Math.min(appliedCoupon?.discount ?? 0, subtotal);
  const isFreeShipping = calculateQualifiesFreeShipping({
    subtotal,
    discountTotal: discount,
    freeShippingMin,
  });

  const shippingCharge = isFreeShipping ? 0 : (selectedZone?.fee ?? 0);
  const total = Math.max(0, subtotal - discount + shippingCharge);

  // Fetch upazilas/thanas when district changes
  useEffect(() => {
    if (!district) return;

    let cancelled = false;

    fetch(`/api/geo?district=${encodeURIComponent(district)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load delivery areas.");
        const data: { areas?: GeoAreaOption[] } = await res.json();
        if (cancelled) return;
        setLoadedAreas({
          district,
          areas: Array.isArray(data.areas) ? data.areas : [],
          error: null,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setLoadedAreas({
            district,
            areas: [],
            error: "Could not load delivery areas. Enter your area manually.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [district]);

  async function handleApplyCoupon() {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;

    setCouponLoading(true);
    setCouponError(null);

    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal }),
      });
      const data = await res.json();

      if (!res.ok) {
        setCouponError(data.error || "Invalid coupon code.");
        setAppliedCoupon(null);
      } else {
        setAppliedCoupon({
          code: data.code ?? code,
          discount: Number(data.discountAmount ?? data.discount ?? 0),
        });
        setCouponInput("");
      }
    } catch {
      setCouponError("Could not validate coupon right now.");
    } finally {
      setCouponLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (
      !fullName.trim() ||
      !phone.trim() ||
      !district.trim() ||
      !address.trim()
    ) {
      setOpenStep(1);
      setError(
        "Please fill in your name, mobile number, district, and full address.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: fullName.trim(),
          phone: phone.trim(),
          altPhone: altPhone.trim() || undefined,
          email: email.trim() || undefined,
          district: district.trim(),
          area: area.trim() || undefined,
          address: address.trim(),
          customerNote: note.trim() || undefined,
          shippingZoneId: selectedZone?.id,
          couponCode: appliedCoupon?.code || undefined,
          website, // honeypot
          items: items.map((item) => ({
            variantId: item.variantId,
            qty: item.qty,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error ||
            "Could not place your order. Please check your details.",
        );
        return;
      }

      clearCart();
      router.push(`/order-success/${encodeURIComponent(data.orderNo)}`);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-white px-6 py-16 text-center">
        <h2 className="font-serif text-2xl font-semibold text-espresso">
          Your bag is empty
        </h2>
        <p className="mt-2 text-sm text-taupe">
          Add a few pieces before heading to checkout.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-flex items-center justify-center rounded-full bg-espresso px-6 py-2.5 text-sm font-medium text-white transition hover:bg-espresso/90"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  const thanas = areas.filter((a) => a.type === "thana");
  const upazilas = areas.filter((a) => a.type === "upazila");

  return (
    <form
      onSubmit={handleSubmit}
      className="grid items-start gap-8 lg:grid-cols-12"
      noValidate
    >
      {/* Hidden honeypot */}
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      {/* LEFT COLUMN: Numbered Step Cards */}
      <div className="space-y-4 lg:col-span-7">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm whitespace-pre-line text-red-700">
            {error}
          </div>
        )}

        {/* STEP 1: Delivery Details */}
        <section className="rounded-2xl border border-border bg-white">
          <button
            type="button"
            onClick={() => setOpenStep(openStep === 1 ? 2 : 1)}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5"
          >
            <div className="flex items-center gap-3.5">
              <StepBadge number={1} active={openStep === 1} />
              <div>
                <h2 className="font-serif text-xl font-semibold text-espresso">
                  Delivery Details
                </h2>
                {openStep !== 1 && fullName && (
                  <p className="text-xs text-taupe">
                    {fullName} • {phone} • {area ? `${area}, ` : ""}
                    {district}
                  </p>
                )}
              </div>
            </div>
            <ChevronDown
              className={cn(
                "h-4 w-4 text-taupe transition-transform",
                openStep === 1 && "rotate-180",
              )}
            />
          </button>

          {openStep === 1 && (
            <div className="space-y-4 border-t border-border/70 px-5 pb-6 pt-5 sm:px-6">
              <div>
                <label htmlFor="fullName" className={labelCls}>
                  Full Name *
                </label>
                <input
                  id="fullName"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className={inputCls}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="phone" className={labelCls}>
                    Mobile Number (BD) *
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="altPhone" className={labelCls}>
                    Alternate Phone (Optional)
                  </label>
                  <input
                    id="altPhone"
                    type="tel"
                    value={altPhone}
                    onChange={(e) => setAltPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="district" className={labelCls}>
                    District *
                  </label>
                  <select
                    id="district"
                    required
                    value={district}
                    onChange={(e) => {
                      setDistrict(e.target.value);
                      setArea("");
                      setManualZoneId(null);
                    }}
                    className={inputCls}
                  >
                    <option value="">Select District</option>
                    {districts.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="area" className={labelCls}>
                    Area / Thana
                  </label>
                  {areas.length > 0 ? (
                    <select
                      id="area"
                      value={area}
                      onChange={(e) => {
                        setArea(e.target.value);
                        setManualZoneId(null);
                      }}
                      disabled={areasLoading}
                      className={inputCls}
                    >
                      <option value="">
                        {areasLoading
                          ? "Loading areas..."
                          : "Select Area / Thana"}
                      </option>
                      {thanas.length > 0 && (
                        <optgroup label="City Thanas">
                          {thanas.map((t) => (
                            <option key={`t-${t.name}`} value={t.name}>
                              {t.name}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {upazilas.length > 0 && (
                        <optgroup label="Upazilas">
                          {upazilas.map((u) => (
                            <option key={`u-${u.name}`} value={u.name}>
                              {u.name}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  ) : (
                    <input
                      id="area"
                      value={area}
                      onChange={(e) => {
                        setArea(e.target.value);
                        setManualZoneId(null);
                      }}
                      placeholder={
                        areasLoading ? "Loading..." : "e.g. Bashundhara R/A"
                      }
                      className={inputCls}
                    />
                  )}
                  {areasError ? (
                    <p className="mt-1.5 text-xs text-red-600" role="status">
                      {areasError}
                    </p>
                  ) : null}
                </div>
              </div>

              <div>
                <label htmlFor="address" className={labelCls}>
                  Full Address *
                </label>
                <textarea
                  id="address"
                  rows={3}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House no, road no, flat/floor, nearby landmark"
                  className={cn(inputCls, "resize-none")}
                />
              </div>

              <div>
                <label htmlFor="email" className={labelCls}>
                  Email (Optional)
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="note" className={labelCls}>
                  Delivery Note (Optional)
                </label>
                <input
                  id="note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Call before arriving"
                  className={inputCls}
                />
              </div>
            </div>
          )}
        </section>

        {/* STEP 2: Delivery Zone */}
        <section className="rounded-2xl border border-border bg-white">
          <button
            type="button"
            onClick={() => setOpenStep(openStep === 2 ? 1 : 2)}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6"
          >
            <div className="flex items-center gap-3.5">
              <StepBadge number={2} active={openStep === 2} />
              <div>
                <h2 className="text-sm font-semibold text-espresso">
                  Delivery Zone
                </h2>
                <p className="text-xs text-taupe">
                  {selectedZone
                    ? `${selectedZone.name}${selectedZone.estimatedDays ? ` • ${selectedZone.estimatedDays}` : ""} • ${isFreeShipping ? "FREE" : formatBDT(selectedZone.fee)}`
                    : "Select your delivery zone"}
                </p>
              </div>
            </div>
            <ChevronDown
              className={cn(
                "h-4 w-4 text-taupe transition-transform",
                openStep === 2 && "rotate-180",
              )}
            />
          </button>

          {openStep === 2 && (
            <div className="space-y-2.5 border-t border-border/70 px-5 pb-5 pt-4 sm:px-6">
              {shippingZones.map((zone) => {
                const selected = zone.id === selectedZone?.id;
                return (
                  <label
                    key={zone.id}
                    className={cn(
                      "flex cursor-pointer items-center justify-between rounded-xl border px-4 py-3 transition",
                      selected
                        ? "border-espresso bg-surface/60"
                        : "border-border hover:border-espresso/40",
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="shippingZone"
                        checked={selected}
                        onChange={() => setManualZoneId(zone.id)}
                        className="h-4 w-4 accent-espresso"
                      />
                      <div>
                        <p className="text-sm font-medium text-espresso">
                          {zone.name}
                        </p>
                        {zone.estimatedDays && (
                          <p className="text-xs text-taupe">
                            {zone.estimatedDays}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-espresso">
                      {isFreeShipping ? (
                        <span className="text-emerald-700">FREE</span>
                      ) : (
                        formatBDT(zone.fee)
                      )}
                    </span>
                  </label>
                );
              })}

              {freeShippingMin > 0 && !isFreeShipping && (
                <p className="pt-1 text-xs text-taupe">
                  Add {formatBDT(Math.max(0, freeShippingMin - (subtotal - discount)))} more to unlock
                  free delivery.
                </p>
              )}
            </div>
          )}
        </section>

        {/* STEP 3: Payment Method (COD only at launch) */}
        <section className="rounded-2xl border border-border bg-white">
          <button
            type="button"
            onClick={() => setOpenStep(openStep === 3 ? 1 : 3)}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left sm:px-6"
          >
            <div className="flex items-center gap-3.5">
              <StepBadge number={3} active={openStep === 3} />
              <div>
                <h2 className="text-sm font-semibold text-espresso">
                  Payment Method
                </h2>
                <p className="text-xs text-taupe">
                  Cash on Delivery — Pay when your parcel arrives
                </p>
              </div>
            </div>
            <ChevronDown
              className={cn(
                "h-4 w-4 text-taupe transition-transform",
                openStep === 3 && "rotate-180",
              )}
            />
          </button>

          {openStep === 3 && (
            <div className="border-t border-border/70 px-5 pb-5 pt-4 sm:px-6">
              <div className="flex items-start gap-3 rounded-xl border border-espresso bg-surface/60 px-4 py-3.5">
                <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-espresso" />
                <div>
                  <p className="text-sm font-medium text-espresso">
                    Cash on Delivery (COD)
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-taupe">
                    Pay in cash when your parcel arrives at your doorstep. No
                    advance payment required.
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Place Order CTA */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-espresso px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-espresso/92 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Placing Order...
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" />
                Place Order • {formatBDT(total)}
              </>
            )}
          </button>

          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-taupe">
            <ShieldCheck className="h-3.5 w-3.5" />
            Pay in cash when your parcel arrives. Easy 7-day size exchange.
          </p>
        </div>
      </div>

      {/* RIGHT COLUMN: Sticky Order Summary */}
      <aside className="rounded-2xl border border-border bg-white p-5 sm:p-6 lg:sticky lg:top-24 lg:col-span-5">
        <h2 className="font-serif text-2xl font-semibold text-espresso">
          Order Summary
        </h2>

        {/* Items */}
        <ul className="mt-5 divide-y divide-border/70">
          {items.map((item) => (
            <li
              key={item.variantId}
              className="flex items-start justify-between gap-3 py-3.5 first:pt-0"
            >
              <div className="flex items-start gap-3">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface">
                  {item.imageKey ? (
                    <Image
                      src={getMediaUrl(item.imageKey)}
                      alt={item.name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  ) : null}
                </div>
                <div>
                  <p className="text-sm font-medium leading-snug text-espresso">
                    {item.name}
                  </p>
                  <p className="mt-0.5 text-xs text-taupe">
                    {[item.color, item.size].filter(Boolean).join(" / ")} ×{" "}
                    {item.qty}
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-sm font-medium text-espresso">
                {formatBDT(item.price * item.qty)}
              </span>
            </li>
          ))}
        </ul>

        {/* Coupon */}
        <div className="mt-5 border-t border-border/70 pt-5">
          {appliedCoupon ? (
            <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              <span>
                Coupon <strong>{appliedCoupon.code}</strong> applied (−
                {formatBDT(discount)})
              </span>
              <button
                type="button"
                onClick={() => setAppliedCoupon(null)}
                aria-label="Remove coupon"
                className="text-emerald-700 hover:text-emerald-950"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (couponInput.trim() && !couponLoading) {
                      handleApplyCoupon();
                    }
                  }
                }}
                placeholder="Enter coupon code"
                className={inputCls}
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                disabled={couponLoading || !couponInput.trim()}
                className="shrink-0 rounded-lg border border-espresso/30 bg-white px-4 py-2 text-sm font-medium text-espresso transition hover:border-espresso hover:bg-surface disabled:opacity-50"
              >
                {couponLoading ? "..." : "Apply"}
              </button>
            </div>
          )}
          {couponError && (
            <p className="mt-1.5 text-xs text-red-600">{couponError}</p>
          )}
        </div>

        {/* Totals */}
        <dl className="mt-5 space-y-2.5 border-t border-border/70 pt-5 text-sm">
          <div className="flex items-center justify-between text-taupe">
            <dt>Subtotal</dt>
            <dd className="font-medium text-espresso">{formatBDT(subtotal)}</dd>
          </div>

          {discount > 0 && (
            <div className="flex items-center justify-between text-emerald-700">
              <dt>Discount ({appliedCoupon?.code})</dt>
              <dd className="font-medium">−{formatBDT(discount)}</dd>
            </div>
          )}

          <div className="flex items-center justify-between text-taupe">
            <dt>Delivery ({selectedZone?.name ?? "Standard"})</dt>
            <dd className="font-medium text-espresso">
              {isFreeShipping ? (
                <span className="font-semibold text-emerald-700">FREE</span>
              ) : (
                formatBDT(shippingCharge)
              )}
            </dd>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-3.5 text-base font-semibold text-espresso">
            <dt>Total (COD)</dt>
            <dd>{formatBDT(total)}</dd>
          </div>
        </dl>
      </aside>
    </form>
  );
}
