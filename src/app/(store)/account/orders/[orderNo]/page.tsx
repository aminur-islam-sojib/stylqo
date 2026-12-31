import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText, Truck } from "lucide-react";
import type { Metadata } from "next";
import { prisma } from "@/server/db/prisma";
import { requireUser } from "@/server/auth/guards";
import { ORDER_STATUS_LABELS } from "@/lib/constants";
import { formatBDT } from "@/lib/format";
import { OrderStatusBadge } from "@/components/admin/order-status-badge";

export const metadata: Metadata = {
  title: "Order Details",
  robots: { index: false, follow: false },
};

async function AccountOrderContent({
  params,
}: {
  params: Promise<{ orderNo: string }>;
}) {
  const { orderNo } = await params;
  const normalizedOrderNo = orderNo.trim().toUpperCase();
  const user = await requireUser(
    `/account/orders/${encodeURIComponent(normalizedOrderNo)}`,
  );

  const order = await prisma.order.findFirst({
    where: {
      orderNo: normalizedOrderNo,
      userId: user.id,
    },
    include: {
      items: true,
      statusHistory: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          toStatus: true,
          createdAt: true,
        },
      },
    },
  });

  if (!order) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/account"
            className="inline-flex items-center gap-1.5 text-xs text-taupe hover:text-espresso"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Account
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-serif text-3xl font-semibold text-espresso sm:text-4xl">
              Order #{order.orderNo}
            </h1>
            <OrderStatusBadge status={order.orderStatus} />
          </div>
          <p className="text-xs text-taupe">
            Placed on{" "}
            {order.createdAt.toLocaleDateString("en-BD", {
              year: "numeric",
              month: "short",
              day: "numeric",
            })}
          </p>
        </div>

        <Link
          href={`/order-success/${encodeURIComponent(order.orderNo)}`}
          className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-4 py-2 text-xs font-medium text-espresso transition hover:border-espresso"
        >
          <FileText className="h-3.5 w-3.5" />
          View / Download Invoice
        </Link>
      </div>

      {/* Delivery & Status Timeline */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-6 text-sm">
          <h2 className="mb-3 font-serif text-xl font-semibold text-espresso">
            Delivery Details
          </h2>
          <p className="font-medium text-espresso">{order.customerName}</p>
          <p className="mt-0.5 tabular-nums text-taupe">{order.phone}</p>
          {[order.area, order.district].filter(Boolean).length > 0 ? (
            <p className="mt-1 text-taupe">
              {[order.area, order.district].filter(Boolean).join(", ")}
            </p>
          ) : null}
          <p className="mt-0.5 text-taupe">{order.address}</p>
          <p className="mt-3 text-xs text-taupe">
            Zone:{" "}
            <span className="font-medium text-espresso">
              {order.shippingName}
            </span>
          </p>
          {order.courierName || order.courierTrackingId ? (
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-espresso">
              <Truck className="h-3.5 w-3.5" />
              {[order.courierName, order.courierTrackingId]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}
        </section>

        <section className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-3 font-serif text-xl font-semibold text-espresso">
            Status Timeline
          </h2>
          <ol className="space-y-2.5 text-xs">
            {order.statusHistory.map((entry) => (
              <li
                key={entry.id}
                className="flex items-center justify-between gap-3 border-b border-border/60 pb-2 last:border-b-0 last:pb-0"
              >
                <span className="font-medium text-espresso">
                  {ORDER_STATUS_LABELS[entry.toStatus] ?? entry.toStatus}
                </span>
                <span className="tabular-nums text-taupe">
                  {entry.createdAt.toLocaleDateString("en-BD", {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* Items & Totals */}
      <section className="rounded-xl border border-border bg-card p-6">
        <h2 className="mb-4 font-serif text-xl font-semibold text-espresso">
          Items
        </h2>
        <ul className="divide-y divide-border/70">
          {order.items.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
            >
              <div>
                <p className="font-medium text-espresso">{item.productName}</p>
                <p className="text-xs text-taupe">
                  {[item.color, item.size].filter(Boolean).join(" / ")} · Qty{" "}
                  {item.qty}
                </p>
              </div>
              <span className="font-semibold tabular-nums text-espresso">
                {formatBDT(item.lineTotal)}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
          <div className="flex justify-between">
            <span className="text-taupe">Subtotal</span>
            <span className="tabular-nums text-espresso">
              {formatBDT(order.subtotal)}
            </span>
          </div>
          {order.discountTotal > 0 ? (
            <div className="flex justify-between text-emerald-700">
              <span>
                Discount{order.couponCode ? ` (${order.couponCode})` : ""}
              </span>
              <span className="tabular-nums">
                −{formatBDT(order.discountTotal)}
              </span>
            </div>
          ) : null}
          <div className="flex justify-between">
            <span className="text-taupe">Delivery ({order.shippingName})</span>
            <span className="tabular-nums text-espresso">
              {order.deliveryFee === 0 ? "FREE" : formatBDT(order.deliveryFee)}
            </span>
          </div>
          <div className="flex justify-between border-t border-border pt-2 text-base font-semibold text-espresso">
            <span>Total (COD)</span>
            <span className="tabular-nums">{formatBDT(order.total)}</span>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function AccountOrderPage({
  params,
}: {
  params: Promise<{ orderNo: string }>;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-xl bg-secondary/60" />
        }
      >
        <AccountOrderContent params={params} />
      </Suspense>
    </div>
  );
}
