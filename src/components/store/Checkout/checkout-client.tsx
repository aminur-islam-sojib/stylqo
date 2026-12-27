"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Loader2, Shirt, Tag, Truck, X } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/cart.store";
import { formatBDT, getMediaUrl, normalizeBDPhone } from "@/lib/format";
import { cn } from "@/lib/utils";

interface ShippingZoneOption {
  id: string;
  name: string;
  fee: number;
  estimatedDays: string | null;
}

interface CheckoutClientProps {
  shippingZones: ShippingZoneOption[];
  freeShippingMin: number | null;
  defaultName?: string;
  defaultPhone?: string;
  defaultEmail?: string;
}

export function CheckoutClient({
  shippingZones,
  freeShippingMin,
  defaultName = "",
  defaultPhone = "",
  defaultEmail = "",
}: CheckoutClientProps) {
  const router = useRouter();
  const items = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clearCart);

  const [mounted, setMounted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [customerName, setCustomerName] = useState(defaultName);
  const [phone, setPhone] = useState(defaultPhone);
  const [altPhone, setAltPhone] = useState("");
  const [email, setEmail] = useState(defaultEmail);
  const [district, setDistrict] = useState("Dhaka");
  const [area, setArea] = useState("");
  const [address, setAddress] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [website, setWebsite] = useState(""); // Anti-spam honeypot
  const [selectedZoneId, setSelectedZoneId] = useState(
    shippingZones[0]?.id ?? "",
  );

  // Coupon state
  const [couponInput, setCouponInput] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
  } | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="h-96 animate-pulse rounded-xl bg-secondary/60" />;
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
        <p className="font-serif text-2xl font-medium text-espresso">
          Your bag is empty
        </p>
        <p className="mt-2 text-sm text-taupe">
          Add some clothes before heading to checkout.
        </p>
        <Link
          href="/shop"
          className="mt-5 inline-flex rounded-md bg-espresso px-5 py-2.5 text-sm font-medium text-ivory transition hover:bg-espresso-soft"
        >
          Browse Shop
        </Link>
      </div>
    );
  }

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const discountTotal = appliedCoupon
    ? Math.min(appliedCoupon.discountAmount, subtotal)
    : 0;
  const afterDiscount = subtotal - discountTotal;
  const qualifiesFreeShipping =
    freeShippingMin !== null && afterDiscount >= freeShippingMin;

  const selectedZone =
    shippingZones.find((z) => z.id === selectedZoneId) ?? shippingZones[0];
  const deliveryFee = qualifiesFreeShipping ? 0 : (selectedZone?.fee ?? 0);
  const total = afterDiscount + deliveryFee;

  async function handleApplyCoupon() {
    const code = couponInput.trim();
    if (!code) return;
    setApplyingCoupon(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Invalid coupon");
        return;
      }
      setAppliedCoupon({
        code: data.code,
        discountAmount: data.discountAmount,
      });
      toast.success(`Coupon ${data.code} applied!`);
    } catch {
      toast.error("Could not validate coupon");
    } finally {
      setApplyingCoupon(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          phone,
          altPhone: altPhone || undefined,
          email: email || undefined,
          district,
          area: area || undefined,
          address,
          customerNote: customerNote || undefined,
          shippingZoneId: selectedZone?.id ?? "",
          couponCode: appliedCoupon?.code ?? undefined,
          website, // Must stay empty
          items: items.map((i) => ({ variantId: i.variantId, qty: i.qty })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Could not place order");
        return;
      }

      const normalizedPhone = normalizeBDPhone(phone);
      clearCart();
      router.push(
        `/order-success/${encodeURIComponent(data.orderNo)}?phone=${encodeURIComponent(normalizedPhone)}`,
      );
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-8 lg:grid-cols-12"
    >
      {/* Hidden Honeypot */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input
          id="website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      {/* Left: Delivery Details */}
      <div className="space-y-6 lg:col-span-7">
        <section className="space-y-4 rounded-xl border border-border bg-card p-6">
          <h2 className="font-serif text-2xl font-semibold text-espresso">
            Delivery Details
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium uppercase tracking-wider text-espresso">
                Full Name *
              </label>
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g., Tanvir Ahmed"
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium uppercase tracking-wider text-espresso">
                Mobile Number (BD) *
              </label>
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium uppercase tracking-wider text-taupe">
                Alternate Phone (Optional)
              </label>
              <input
                type="tel"
                value={altPhone}
                onChange={(e) => setAltPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium uppercase tracking-wider text-espresso">
                District *
              </label>
              <input
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g., Dhaka"
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium uppercase tracking-wider text-taupe">
                Area / Thana
              </label>
              <input
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g., Bashundhara R/A"
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium uppercase tracking-wider text-espresso">
                Full Address *
              </label>
              <textarea
                required
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House no, road no, flat/floor, nearby landmark"
                className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium uppercase tracking-wider text-taupe">
                Email (Optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium uppercase tracking-wider text-taupe">
                Delivery Note (Optional)
              </label>
              <input
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="e.g., Call before arriving"
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
              />
            </div>
          </div>
        </section>

        {/* Shipping Zone Selector */}
        <section className="space-y-4 rounded-xl border border-border bg-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-semibold text-espresso">
              Delivery Zone
            </h2>
            {freeShippingMin !== null && !qualifiesFreeShipping ? (
              <p className="text-xs text-taupe">
                Add{" "}
                <span className="font-medium text-espresso">
                  {formatBDT(freeShippingMin - afterDiscount)}
                </span>{" "}
                more for free shipping
              </p>
            ) : qualifiesFreeShipping ? (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                Free shipping unlocked!
              </span>
            ) : null}
          </div>

          <div className="space-y-2.5">
            {shippingZones.map((zone) => {
              const active = zone.id === selectedZone?.id;
              return (
                <label
                  key={zone.id}
                  className={cn(
                    "flex cursor-pointer items-center justify-between rounded-lg border p-3.5 transition",
                    active
                      ? "border-espresso bg-secondary/40"
                      : "border-border bg-background hover:border-espresso/40",
                  )}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="shippingZone"
                      checked={active}
                      onChange={() => setSelectedZoneId(zone.id)}
                      className="accent-espresso"
                    />
                    <div>
                      <p className="text-sm font-medium text-espresso">
                        {zone.name}
                      </p>
                      {zone.estimatedDays ? (
                        <p className="text-xs text-taupe">
                          Estimated: {zone.estimatedDays}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <span className="text-sm font-semibold tabular-nums text-espresso">
                    {qualifiesFreeShipping ? "FREE" : formatBDT(zone.fee)}
                  </span>
                </label>
              );
            })}
          </div>
        </section>

        {/* Payment Method (COD Only) */}
        <section className="flex items-start gap-3 rounded-xl border border-espresso/30 bg-secondary/40 p-5">
          <Truck className="mt-0.5 h-5 w-5 shrink-0 text-espresso" />
          <div>
            <p className="text-sm font-semibold text-espresso">
              Cash on Delivery (COD)
            </p>
            <p className="mt-0.5 text-xs text-taupe">
              No online payment needed. Pay in cash when your parcel arrives.
              We&apos;ll give you a quick confirmation call before dispatch.
            </p>
          </div>
        </section>
      </div>

      {/* Right: Order Summary */}
      <div className="lg:col-span-5">
        <div className="sticky top-24 space-y-5 rounded-xl border border-border bg-card p-6">
          <h2 className="font-serif text-2xl font-semibold text-espresso">
            Order Summary
          </h2>

          <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item.variantId} className="flex gap-3">
                <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded bg-secondary/60">
                  {item.imageKey ? (
                    <Image
                      src={getMediaUrl(item.imageKey)}
                      alt={item.name}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-taupe/70">
                      <Shirt className="h-4 w-4" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-espresso">
                    {item.name}
                  </p>
                  <p className="text-xs text-taupe">
                    {item.color} / {item.size} × {item.qty}
                  </p>
                </div>
                <span className="text-sm font-medium tabular-nums text-espresso">
                  {formatBDT(item.price * item.qty)}
                </span>
              </div>
            ))}
          </div>

          {/* Coupon */}
          <div className="border-t border-border pt-4">
            {appliedCoupon ? (
              <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Tag className="h-3.5 w-3.5" />
                  {appliedCoupon.code} applied (-
                  {formatBDT(appliedCoupon.discountAmount)})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponInput("");
                  }}
                  aria-label="Remove coupon"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Coupon code"
                  className="h-9 flex-1 rounded-md border border-border bg-background px-3 text-sm uppercase text-espresso outline-none focus:border-espresso"
                />
                <button
                  type="button"
                  disabled={applyingCoupon || !couponInput.trim()}
                  onClick={handleApplyCoupon}
                  className="rounded-md border border-espresso px-3.5 text-xs font-medium text-espresso transition hover:bg-secondary disabled:opacity-50"
                >
                  {applyingCoupon ? "..." : "Apply"}
                </button>
              </div>
            )}
          </div>

          {/* Totals */}
          <div className="space-y-2 border-t border-border pt-4 text-sm">
            <div className="flex justify-between text-taupe">
              <span>Subtotal</span>
              <span className="tabular-nums text-espresso">
                {formatBDT(subtotal)}
              </span>
            </div>
            {discountTotal > 0 ? (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span className="tabular-nums">
                  -{formatBDT(discountTotal)}
                </span>
              </div>
            ) : null}
            <div className="flex justify-between text-taupe">
              <span>Delivery ({selectedZone?.name})</span>
              <span className="tabular-nums text-espresso">
                {deliveryFee === 0 ? "FREE" : formatBDT(deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between border-t border-border pt-3 text-base font-semibold text-espresso">
              <span>Total (COD)</span>
              <span className="tabular-nums">{formatBDT(total)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-espresso text-sm font-medium text-ivory transition hover:bg-espresso-soft disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Placing Order...
              </>
            ) : (
              `Place COD Order · ${formatBDT(total)}`
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
