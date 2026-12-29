"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  ClipboardCheck,
  FileText,
  Home,
  Loader2,
  MapPin,
  MessageCircle,
  Package,
  Search,
  ShoppingBag,
  Truck,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBDT } from "@/lib/format";

type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PACKED"
  | "DISPATCHED"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURNED";

interface TrackedOrderItem {
  id: string;
  productName: string;
  color?: string | null;
  size?: string | null;
  qty: number;
  unitPrice?: number;
  lineTotal: number;
}

interface TrackedOrder {
  orderNo: string;
  orderStatus?: OrderStatus | string;
  status?: OrderStatus | string;
  customerName: string;
  phone?: string;
  area?: string | null;
  district?: string | null;
  shippingName?: string | null;
  createdAt: string;
  subtotal?: number;
  discountTotal?: number;
  couponCode?: string | null;
  deliveryFee?: number;
  total: number;
  courierName?: string | null;
  trackingCode?: string | null;
  canViewInvoice?: boolean;
  items: TrackedOrderItem[];
}

const STEPS = [
  {
    key: "PENDING",
    label: "Pending",
    fullLabel: "Pending Confirmation",
    icon: ClipboardCheck,
  },
  { key: "CONFIRMED", label: "Confirmed", fullLabel: "Confirmed", icon: Check },
  { key: "PACKED", label: "Packed", fullLabel: "Packed", icon: Package },
  {
    key: "DISPATCHED",
    label: "Dispatched",
    fullLabel: "Dispatched",
    icon: Truck,
  },
  { key: "DELIVERED", label: "Delivered", fullLabel: "Delivered", icon: Home },
] as const;

const STATUS_META: Record<
  string,
  { label: string; badge: string; headerTint: string }
> = {
  PENDING: {
    label: "Pending Confirmation",
    badge: "bg-amber-50 text-amber-800 border-amber-200/80",
    headerTint: "from-amber-50/60 via-white to-white",
  },
  CONFIRMED: {
    label: "Confirmed",
    badge: "bg-sky-50 text-sky-800 border-sky-200/80",
    headerTint: "from-sky-50/50 via-white to-white",
  },
  PACKED: {
    label: "Packed",
    badge: "bg-indigo-50 text-indigo-800 border-indigo-200/80",
    headerTint: "from-indigo-50/50 via-white to-white",
  },
  DISPATCHED: {
    label: "Dispatched",
    badge: "bg-violet-50 text-violet-800 border-violet-200/80",
    headerTint: "from-violet-50/50 via-white to-white",
  },
  DELIVERED: {
    label: "Delivered",
    badge: "bg-emerald-50 text-emerald-800 border-emerald-200/80",
    headerTint: "from-emerald-50/70 via-white to-white",
  },
  CANCELLED: {
    label: "Cancelled",
    badge: "bg-rose-50 text-rose-700 border-rose-200/80",
    headerTint: "from-rose-50/60 via-white to-white",
  },
  RETURNED: {
    label: "Returned",
    badge: "bg-stone-100 text-stone-700 border-stone-200",
    headerTint: "from-stone-50 via-white to-white",
  },
};

function getStepIndex(status: string): number {
  const normalized = status.toUpperCase();
  if (normalized === "PENDING_CONFIRMATION") return 0;
  const idx = STEPS.findIndex((s) => s.key === normalized);
  return idx === -1 ? 0 : idx;
}

export function TrackOrderClient({
  initialOrderNo = "",
  initialPhone = "",
  whatsappNumber,
}: {
  initialOrderNo?: string;
  initialPhone?: string;
  whatsappNumber?: string | null;
}) {
  const [orderNo, setOrderNo] = useState(initialOrderNo);
  const [phone, setPhone] = useState(initialPhone);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  const track = useCallback(async (no: string, ph: string) => {
    const cleanNo = no.trim().toUpperCase();
    const cleanPhone = ph.trim();
    if (!cleanNo || !cleanPhone) {
      setError("Please enter both your order number and mobile number.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        orderNo: cleanNo,
        phone: cleanPhone,
      });
      const res = await fetch(`/api/orders/track?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) {
        setOrder(null);
        setError(
          data.error ||
            "No matching order found. Please check your order number and phone.",
        );
        return;
      }

      setOrder(data.order ?? data);
    } catch {
      setOrder(null);
      setError("Could not look up your order right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-fetch when redirected from /order-success with query params
  useEffect(() => {
    if (initialOrderNo && initialPhone) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      track(initialOrderNo, initialPhone);
    }
  }, [initialOrderNo, initialPhone, track]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    track(orderNo, phone);
  }

  const rawStatus = (order?.orderStatus ?? order?.status ?? "PENDING").toUpperCase();
  const normalizedStatus =
    rawStatus === "PENDING_CONFIRMATION" ? "PENDING" : rawStatus;
  const statusInfo = STATUS_META[normalizedStatus] ?? STATUS_META.PENDING;
  const isTerminalNegative =
    normalizedStatus === "CANCELLED" || normalizedStatus === "RETURNED";
  const activeIndex = getStepIndex(normalizedStatus);
  const progressPercent = (activeIndex / (STEPS.length - 1)) * 100;

  const formattedDate = order?.createdAt
    ? new Date(order.createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "";

  const locationLabel = [order?.area, order?.district]
    .filter(Boolean)
    .join(", ");

  const invoiceHref = order
    ? `/order-success/${encodeURIComponent(order.orderNo)}`
    : "#";

  const whatsappHref =
    whatsappNumber && order
      ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
          `Hi STYLQO! I have a question about order #${order.orderNo}.`,
        )}`
      : null;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Search Card */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-border bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] sm:p-6"
      >
        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <label
              htmlFor="track-order-no"
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso"
            >
              Order Number
            </label>
            <input
              id="track-order-no"
              value={orderNo}
              onChange={(e) => setOrderNo(e.target.value)}
              placeholder="e.g. STQ-924096"
              className="h-11 w-full rounded-xl border border-border bg-white px-3.5 text-sm text-espresso placeholder:text-taupe/60 outline-none transition focus:border-espresso focus:ring-2 focus:ring-espresso/10"
            />
          </div>

          <div>
            <label
              htmlFor="track-phone"
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-espresso"
            >
              Phone Number
            </label>
            <input
              id="track-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="h-11 w-full rounded-xl border border-border bg-white px-3.5 text-sm text-espresso placeholder:text-taupe/60 outline-none transition focus:border-espresso focus:ring-2 focus:ring-espresso/10"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-espresso px-6 text-sm font-medium text-white transition hover:bg-espresso/90 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Search className="h-4 w-4" />
            )}
            Track
          </button>
        </div>

        {error && (
          <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {error}
          </p>
        )}
      </form>

      {/* Result Card */}
      {order && (
        <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          {/* Status-tinted Header Strip */}
          <div
            className={cn(
              "border-b border-border/80 bg-linear-to-br px-5 py-6 sm:px-7",
              statusInfo.headerTint,
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-taupe">
                  Order #{order.orderNo}
                </p>
                <h2 className="mt-1 font-serif text-3xl font-semibold text-espresso">
                  {order.customerName}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-taupe">
                  {formattedDate && <span>Placed {formattedDate}</span>}
                  {locationLabel && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {locationLabel}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-start gap-2 sm:items-end">
                <span
                  className={cn(
                    "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold",
                    statusInfo.badge,
                  )}
                >
                  {statusInfo.label}
                </span>
                <p className="text-xs text-taupe">
                  Total (COD):{" "}
                  <span className="font-semibold tabular-nums text-espresso">
                    {formatBDT(order.total)}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Connected Progress Stepper */}
          <div className="border-b border-border/80 px-5 py-7 sm:px-7">
            {isTerminalNegative ? (
              <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-3.5 text-sm text-rose-800">
                <XCircle className="h-5 w-5 shrink-0" />
                <div>
                  <p className="font-semibold">Order {statusInfo.label}</p>
                  <p className="text-xs text-rose-700/90">
                    Need help or want to place a new order? Reach out to our
                    support team.
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Desktop Horizontal Stepper */}
                <div className="relative hidden sm:block">
                  {/* Track Background */}
                  <div className="absolute left-10 right-10 top-5 h-0.5 bg-border" />
                  {/* Filled Progress Line */}
                  <div
                    className="absolute left-10 top-5 h-0.5 bg-espresso transition-all duration-500"
                    style={{
                      width: `calc((100% - 5rem) * ${progressPercent / 100})`,
                    }}
                  />

                  <ol className="relative grid grid-cols-5">
                    {STEPS.map((step, i) => {
                      const Icon = step.icon;
                      const isDone = i < activeIndex;
                      const isCurrent = i === activeIndex;

                      return (
                        <li
                          key={step.key}
                          className="flex flex-col items-center text-center"
                        >
                          <div
                            className={cn(
                              "flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all",
                              isDone &&
                                "border-espresso bg-espresso text-white",
                              isCurrent &&
                                "border-espresso bg-espresso text-white ring-4 ring-espresso/12",
                              !isDone &&
                                !isCurrent &&
                                "border-border bg-white text-taupe",
                            )}
                          >
                            {isDone ? (
                              <Check className="h-4 w-4" strokeWidth={2.5} />
                            ) : (
                              <Icon className="h-4 w-4" />
                            )}
                          </div>
                          <p
                            className={cn(
                              "mt-2.5 max-w-24 text-xs leading-snug",
                              isCurrent || isDone
                                ? "font-semibold text-espresso"
                                : "text-taupe",
                            )}
                          >
                            {i === 0 ? step.fullLabel : step.label}
                          </p>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                {/* Mobile Vertical Stepper */}
                <ol className="space-y-4 sm:hidden">
                  {STEPS.map((step, i) => {
                    const Icon = step.icon;
                    const isDone = i < activeIndex;
                    const isCurrent = i === activeIndex;
                    const isLast = i === STEPS.length - 1;

                    return (
                      <li key={step.key} className="relative flex gap-3.5">
                        {!isLast && (
                          <span
                            className={cn(
                              "absolute left-3.75 top-8 h-[calc(100%-8px)] w-0.5",
                              isDone ? "bg-espresso" : "bg-border",
                            )}
                          />
                        )}
                        <div
                          className={cn(
                            "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2",
                            isDone || isCurrent
                              ? "border-espresso bg-espresso text-white"
                              : "border-border bg-white text-taupe",
                          )}
                        >
                          {isDone ? (
                            <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                          ) : (
                            <Icon className="h-3.5 w-3.5" />
                          )}
                        </div>
                        <div className="pt-1">
                          <p
                            className={cn(
                              "text-sm",
                              isDone || isCurrent
                                ? "font-semibold text-espresso"
                                : "text-taupe",
                            )}
                          >
                            {step.fullLabel}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </>
            )}

            {/* Optional Courier Info */}
            {(order.courierName || order.trackingCode) && (
              <div className="mt-5 flex flex-wrap items-center gap-4 rounded-xl bg-surface px-4 py-2.5 text-xs text-taupe">
                {order.courierName && (
                  <span>
                    Courier:{" "}
                    <strong className="text-espresso">
                      {order.courierName}
                    </strong>
                  </span>
                )}
                {order.trackingCode && (
                  <span>
                    Tracking ID:{" "}
                    <strong className="tabular-nums text-espresso">
                      {order.trackingCode}
                    </strong>
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Items & Totals */}
          <div className="px-5 py-6 sm:px-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-espresso">
              Items
            </p>

            <ul className="mt-3 divide-y divide-border/70">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-4 py-3.5"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-surface">
                      <ShoppingBag className="h-4 w-4 text-taupe/60" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-espresso">
                        {item.productName}
                      </p>
                      <p className="mt-0.5 text-xs text-taupe">
                        {[item.color, item.size].filter(Boolean).join(" / ")} ×{" "}
                        {item.qty}
                      </p>
                    </div>
                  </div>

                  <span className="shrink-0 text-sm font-medium tabular-nums text-espresso">
                    {formatBDT(item.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Totals Breakdown matching Invoice */}
            <div className="mt-4 border-t border-border/80 pt-4 text-sm">
              {typeof order.subtotal === "number" && (
                <div className="mb-2 flex justify-between px-1 text-taupe">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-espresso">
                    {formatBDT(order.subtotal)}
                  </span>
                </div>
              )}

              {typeof order.discountTotal === "number" &&
                order.discountTotal > 0 && (
                  <div className="mb-2 flex justify-between px-1 text-emerald-700">
                    <span>
                      Discount{order.couponCode ? ` (${order.couponCode})` : ""}
                    </span>
                    <span className="tabular-nums">
                      −{formatBDT(order.discountTotal)}
                    </span>
                  </div>
                )}

              {typeof order.deliveryFee === "number" && (
                <div className="mb-3 flex justify-between px-1 text-taupe">
                  <span>
                    Delivery
                    {order.shippingName ? ` (${order.shippingName})` : ""}
                  </span>
                  <span className="tabular-nums text-espresso">
                    {order.deliveryFee === 0
                      ? "FREE"
                      : formatBDT(order.deliveryFee)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between rounded-lg bg-[#F2F2F2] px-4 py-3 text-base font-semibold text-espresso">
                <span>Total (COD)</span>
                <span className="tabular-nums">{formatBDT(order.total)}</span>
              </div>
            </div>

            {/* Footer Action Strip */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-1">
              {order.canViewInvoice ? (
                <Link
                  href={invoiceHref}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-4 py-2 text-xs font-medium text-espresso transition hover:border-espresso"
                >
                  <FileText className="h-3.5 w-3.5" />
                  View / Download Invoice
                </Link>
              ) : (
                <span />
              )}

              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 transition hover:text-emerald-950"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Need help on WhatsApp?
                </a>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
