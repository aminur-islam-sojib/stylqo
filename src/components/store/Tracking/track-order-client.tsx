"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Loader2, Search, Truck } from "lucide-react";
import type { OrderStatus } from "@/generated/prisma/client";
import { ORDER_STATUS_LABELS } from "@/lib/constants";
import { formatBDT } from "@/lib/format";
import { OrderStatusBadge } from "@/components/admin/order-status-badge";
import { cn } from "@/lib/utils";

const TIMELINE_STEPS: OrderStatus[] = [
  "PENDING_CONFIRMATION",
  "CONFIRMED",
  "PACKED",
  "DISPATCHED",
  "DELIVERED",
];

interface TrackedOrder {
  orderNo: string;
  customerName: string;
  district: string;
  area: string | null;
  shippingName: string;
  subtotal: number;
  discountTotal: number;
  deliveryFee: number;
  total: number;
  paymentStatus: string;
  orderStatus: OrderStatus;
  courierName: string | null;
  courierTrackingId: string | null;
  createdAt: string;
  items: {
    id: string;
    productName: string;
    size: string;
    color: string;
    qty: number;
    unitPrice: number;
    lineTotal: number;
  }[];
  statusHistory: {
    id: string;
    toStatus: OrderStatus;
    note: string | null;
    createdAt: string;
  }[];
}

export function TrackOrderClient() {
  const searchParams = useSearchParams();
  const initialOrderNo = searchParams.get("orderNo") ?? "";
  const initialPhone = searchParams.get("phone") ?? "";

  const [orderNo, setOrderNo] = useState(initialOrderNo);
  const [phone, setPhone] = useState(initialPhone);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  const lookup = useCallback(async (no: string, ph: string) => {
    setLoading(true);
    setError(null);
    setOrder(null);
    try {
      const qs = new URLSearchParams({ orderNo: no.trim(), phone: ph.trim() });
      const res = await fetch(`/api/orders/track?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Order not found");
        return;
      }
      setOrder(data);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialOrderNo && initialPhone) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      lookup(initialOrderNo, initialPhone);
    }
  }, [initialOrderNo, initialPhone, lookup]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    lookup(orderNo, phone);
  }

  const currentStepIndex = order
    ? TIMELINE_STEPS.indexOf(order.orderStatus)
    : -1;
  const isTerminated =
    order?.orderStatus === "CANCELLED" || order?.orderStatus === "RETURNED";

  return (
    <div className="space-y-8">
      {/* Lookup Form */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-card p-6 sm:grid-cols-12 sm:items-end"
      >
        <div className="space-y-1.5 sm:col-span-5">
          <label className="text-xs font-medium uppercase tracking-wider text-espresso">
            Order Number
          </label>
          <input
            required
            value={orderNo}
            onChange={(e) => setOrderNo(e.target.value)}
            placeholder="e.g., STQ-482913"
            className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm uppercase text-espresso outline-none focus:border-espresso"
          />
        </div>

        <div className="space-y-1.5 sm:col-span-4">
          <label className="text-xs font-medium uppercase tracking-wider text-espresso">
            Phone Number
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

        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-espresso px-5 text-sm font-medium text-ivory transition hover:bg-espresso-soft disabled:opacity-60 sm:col-span-3"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          Track
        </button>
      </form>

      {error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {order ? (
        <div className="space-y-6 rounded-xl border border-border bg-card p-6 sm:p-8">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
            <div>
              <p className="text-xs uppercase tracking-wider text-taupe">
                Order #{order.orderNo}
              </p>
              <h2 className="mt-1 font-serif text-3xl font-semibold text-espresso">
                {order.customerName}
              </h2>
              <p className="mt-1 text-xs text-taupe">
                Placed{" "}
                {new Date(order.createdAt).toLocaleDateString("en-BD", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}{" "}
                · {[order.area, order.district].filter(Boolean).join(", ")}
              </p>
            </div>
            <OrderStatusBadge status={order.orderStatus} />
          </div>

          {/* Visual Timeline */}
          {isTerminated ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              This order was marked as{" "}
              <span className="font-semibold">
                {ORDER_STATUS_LABELS[order.orderStatus]}
              </span>
              .
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 py-2 sm:grid-cols-5">
              {TIMELINE_STEPS.map((step, idx) => {
                const completed = currentStepIndex >= idx;
                const active = currentStepIndex === idx;
                return (
                  <div
                    key={step}
                    className="flex items-center gap-3 sm:flex-col sm:text-center"
                  >
                    <div
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold transition",
                        completed
                          ? "border-espresso bg-espresso text-ivory"
                          : "border-border bg-background text-taupe",
                        active && "ring-4 ring-espresso/15",
                      )}
                    >
                      {completed ? <Check className="h-4 w-4" /> : idx + 1}
                    </div>
                    <p
                      className={cn(
                        "text-xs font-medium",
                        completed ? "text-espresso" : "text-taupe",
                      )}
                    >
                      {ORDER_STATUS_LABELS[step]}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Courier Info (when dispatched) */}
          {order.courierName || order.courierTrackingId ? (
            <div className="flex items-center gap-3 rounded-lg border border-border bg-secondary/40 px-4 py-3 text-sm text-espresso">
              <Truck className="h-4 w-4 shrink-0" />
              <span>
                {order.courierName ? `${order.courierName} · ` : ""}
                Tracking ID:{" "}
                <span className="font-semibold">
                  {order.courierTrackingId ?? "Pending"}
                </span>
              </span>
            </div>
          ) : null}

          {/* Items Summary */}
          <div className="border-t border-border pt-5">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-espresso">
              Items
            </h3>
            <div className="divide-y divide-border">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-espresso">
                      {item.productName}
                    </p>
                    <p className="text-xs text-taupe">
                      {item.color} / {item.size} × {item.qty}
                    </p>
                  </div>
                  <span className="tabular-nums text-espresso">
                    {formatBDT(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-sm font-semibold text-espresso">
              <span>
                Total ({order.paymentStatus === "PAID" ? "Paid" : "COD"})
              </span>
              <span className="tabular-nums">{formatBDT(order.total)}</span>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
