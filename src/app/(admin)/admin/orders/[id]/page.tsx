import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, MessageCircle, Phone } from "lucide-react";
import { prisma } from "@/server/db/prisma";
import { requireStaff } from "@/server/auth/guards";
import { formatBDT } from "@/lib/format";
import { ORDER_STATUS_LABELS } from "@/lib/constants";
import { OrderStatusBadge } from "@/components/admin/order-status-badge";
import { PrintButton } from "@/components/store/Checkout/print-button";
import { OrderDetailActions } from "@/components/admin/order/order-detail-actions";

export const instant = false;

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireStaff();

  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      statusHistory: {
        orderBy: { createdAt: "desc" },
        include: {
          changedBy: { select: { name: true } },
        },
      },
    },
  });

  if (!order) notFound();

  const priorRiskCount = await prisma.order.count({
    where: {
      phone: order.phone,
      id: { not: order.id },
      orderStatus: { in: ["CANCELLED", "RETURNED"] },
    },
  });

  const waDigits = order.phone.startsWith("0")
    ? `88${order.phone}`
    : order.phone;
  const waMessage = encodeURIComponent(
    `Assalamu Alaikum ${order.customerName}, calling from STYLQO regarding your order ${order.orderNo} (Total: ৳${order.total}). Please confirm so we can dispatch your parcel!`,
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs text-taupe hover:text-espresso print:hidden"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Orders
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-sans text-3xl font-semibold text-espresso">
              {order.orderNo}
            </h1>
            <OrderStatusBadge status={order.orderStatus} />
            {order.stockRestored ? (
              <span className="rounded bg-stone-200 px-2 py-0.5 text-[10px] font-medium uppercase text-stone-700">
                Stock Restored
              </span>
            ) : null}
          </div>
          <p className="text-xs text-taupe">
            Placed on{" "}
            {order.createdAt.toLocaleString("en-BD", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
        </div>

        <PrintButton label="Print Packing Slip" />
      </div>

      {priorRiskCount > 0 ? (
        <div className="flex items-center gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 print:hidden">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            This phone number has{" "}
            <strong className="font-semibold">{priorRiskCount}</strong> prior
            cancelled or returned order(s). Please verify before dispatch.
          </span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Invoice & History */}
        <div className="space-y-6 lg:col-span-8">
          {/* Customer Card */}
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1 text-sm">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-taupe">
                  Customer & Delivery
                </h2>
                <p className="text-base font-semibold text-espresso">
                  {order.customerName}
                </p>
                <p className="text-espresso">
                  {order.phone}
                  {order.altPhone ? ` / ${order.altPhone}` : ""}
                </p>
                {order.email ? (
                  <p className="text-xs text-taupe">{order.email}</p>
                ) : null}
                <p className="pt-1 text-taupe">
                  {[order.area, order.district].filter(Boolean).join(", ")} —{" "}
                  {order.shippingName}
                </p>
                <p className="max-w-md text-espresso">{order.address}</p>
                {order.customerNote ? (
                  <p className="mt-2 rounded-md bg-secondary/50 px-3 py-1.5 text-xs text-espresso">
                    Customer note: {order.customerNote}
                  </p>
                ) : null}
              </div>

              <div className="flex gap-2 print:hidden">
                <a
                  href={`tel:${order.phone}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-2 text-xs font-medium text-espresso hover:border-espresso"
                >
                  <Phone className="h-3.5 w-3.5" />
                  Call
                </a>
                <a
                  href={`https://wa.me/${waDigits}?text=${waMessage}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  WhatsApp
                </a>
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className="overflow-x-auto rounded-xl border border-border bg-card p-6">
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-taupe">
              Items Ordered
            </h2>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase tracking-wider text-taupe">
                <tr>
                  <th className="py-2 font-medium">Product</th>
                  <th className="py-2 text-center font-medium">Qty</th>
                  <th className="py-2 text-right font-medium">Unit Price</th>
                  <th className="py-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-espresso">
                        {item.productName}
                      </p>
                      <p className="text-xs text-taupe">
                        {item.color} / {item.size} · {item.sku}
                      </p>
                    </td>
                    <td className="py-3 text-center tabular-nums text-espresso">
                      {item.qty}
                    </td>
                    <td className="py-3 text-right tabular-nums text-taupe">
                      {formatBDT(item.unitPrice)}
                    </td>
                    <td className="py-3 text-right font-medium tabular-nums text-espresso">
                      {formatBDT(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 ml-auto max-w-xs space-y-1.5 border-t border-border pt-3 text-sm">
              <div className="flex justify-between text-taupe">
                <span>Subtotal</span>
                <span className="tabular-nums text-espresso">
                  {formatBDT(order.subtotal)}
                </span>
              </div>
              {order.discountTotal > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount ({order.couponCode})</span>
                  <span className="tabular-nums">
                    -{formatBDT(order.discountTotal)}
                  </span>
                </div>
              ) : null}
              <div className="flex justify-between text-taupe">
                <span>Delivery</span>
                <span className="tabular-nums text-espresso">
                  {order.deliveryFee === 0
                    ? "FREE"
                    : formatBDT(order.deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 text-base font-semibold text-espresso">
                <span>
                  Total ({order.paymentStatus === "PAID" ? "PAID" : "COD"})
                </span>
                <span className="tabular-nums">{formatBDT(order.total)}</span>
              </div>
            </div>
          </div>

          {/* Audit History */}
          <div className="rounded-xl border border-border bg-card p-6 print:hidden">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-taupe">
              Status History
            </h2>
            <ul className="space-y-3">
              {order.statusHistory.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-start justify-between gap-2 border-b border-border/60 pb-3 text-xs last:border-none last:pb-0"
                >
                  <div>
                    <p className="font-medium text-espresso">
                      {entry.fromStatus
                        ? `${ORDER_STATUS_LABELS[entry.fromStatus]} → `
                        : ""}
                      {ORDER_STATUS_LABELS[entry.toStatus]}
                    </p>
                    {entry.note ? (
                      <p className="mt-0.5 text-taupe">{entry.note}</p>
                    ) : null}
                  </div>
                  <div className="text-right text-taupe">
                    <p>
                      {entry.createdAt.toLocaleString("en-BD", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                    {entry.changedBy?.name ? (
                      <p className="text-[11px]">by {entry.changedBy.name}</p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="lg:col-span-4">
          <OrderDetailActions
            orderId={order.id}
            currentStatus={order.orderStatus}
            stockRestored={order.stockRestored}
            initialCourierName={order.courierName ?? ""}
            initialTrackingId={order.courierTrackingId ?? ""}
            initialAdminNote={order.adminNote ?? ""}
          />
        </div>
      </div>
    </div>
  );
}
