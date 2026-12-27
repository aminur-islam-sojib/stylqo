import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, MessageCircle, Truck } from "lucide-react";
import type { Metadata } from "next";
import { prisma } from "@/server/db/prisma";
import { formatBDT, normalizeBDPhone } from "@/lib/format";
import { PrintButton } from "@/components/store/Checkout/print-button";

export const metadata: Metadata = {
  title: "Order Confirmed",
  robots: { index: false, follow: false },
};

interface OrderSuccessProps {
  params: Promise<{ orderNo: string }>;
  searchParams: Promise<{ phone?: string }>;
}

async function OrderSuccessContent({
  params,
  searchParams,
}: OrderSuccessProps) {
  const [{ orderNo }, sp] = await Promise.all([params, searchParams]);
  const normalizedPhone = sp.phone ? normalizeBDPhone(sp.phone) : "";

  if (!normalizedPhone) {
    notFound();
  }

  const [order, settings] = await Promise.all([
    prisma.order.findFirst({
      where: {
        orderNo: orderNo.toUpperCase(),
        phone: normalizedPhone,
      },
      include: { items: true },
    }),
    prisma.storeSetting.findUnique({
      where: { id: "default" },
      select: { whatsappNumber: true, supportPhone: true },
    }),
  ]);

  if (!order) {
    notFound();
  }

  const whatsappText = encodeURIComponent(
    `Hi STYLQO! I just placed order ${order.orderNo}.`,
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Success Banner */}
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-6 text-center print:border-none print:bg-white">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-700 print:hidden" />
        <p className="mt-3 text-xs font-medium uppercase tracking-[0.2em] text-emerald-800">
          Order Placed Successfully
        </p>
        <h1 className="mt-1 font-serif text-4xl font-semibold text-espresso">
          Thank you, {order.customerName}!
        </h1>
        <p className="mt-2 text-sm text-taupe">
          Your order number is{" "}
          <span className="font-semibold text-espresso">{order.orderNo}</span>.
          We&apos;ll call{" "}
          <span className="font-medium text-espresso">{order.phone}</span>{" "}
          shortly to confirm before dispatch.
        </p>
      </div>

      {/* COD Payment Reminder */}
      <div className="flex items-center justify-between gap-4 rounded-xl border border-espresso/20 bg-secondary/40 px-5 py-4">
        <div className="flex items-center gap-3">
          <Truck className="h-5 w-5 shrink-0 text-espresso" />
          <div className="text-sm">
            <p className="font-semibold text-espresso">Cash on Delivery</p>
            <p className="text-xs text-taupe">
              Please keep the exact cash ready when your parcel arrives.
            </p>
          </div>
        </div>
        <p className="text-xl font-semibold tabular-nums text-espresso">
          {formatBDT(order.total)}
        </p>
      </div>

      {/* Printable Invoice Card */}
      <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
          <div>
            <p className="font-serif text-2xl font-semibold tracking-[0.2em] text-espresso">
              STYLQO
            </p>
            <p className="mt-1 text-xs text-taupe">
              Order #{order.orderNo} ·{" "}
              {order.createdAt.toLocaleDateString("en-BD", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </p>
          </div>

          <div className="text-left text-xs text-taupe sm:text-right">
            <p className="font-semibold text-espresso">{order.customerName}</p>
            <p>{order.phone}</p>
            <p>{[order.area, order.district].filter(Boolean).join(", ")}</p>
            <p className="max-w-xs">{order.address}</p>
          </div>
        </div>

        {/* Items Table */}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs uppercase tracking-wider text-taupe">
              <tr>
                <th className="py-2.5 font-medium">Item</th>
                <th className="py-2.5 text-center font-medium">Qty</th>
                <th className="py-2.5 text-right font-medium">Price</th>
                <th className="py-2.5 text-right font-medium">Total</th>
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
        </div>

        {/* Totals */}
        <div className="mt-5 ml-auto max-w-xs space-y-2 border-t border-border pt-4 text-sm">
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
            <span>Delivery ({order.shippingName})</span>
            <span className="tabular-nums text-espresso">
              {order.deliveryFee === 0 ? "FREE" : formatBDT(order.deliveryFee)}
            </span>
          </div>
          <div className="flex justify-between border-t border-border pt-2.5 text-base font-semibold text-espresso">
            <span>Total (COD)</span>
            <span className="tabular-nums">{formatBDT(order.total)}</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3 print:hidden">
        <PrintButton />

        <Link
          href={`/track-order?orderNo=${encodeURIComponent(order.orderNo)}&phone=${encodeURIComponent(order.phone)}`}
          className="rounded-md bg-espresso px-5 py-2 text-sm font-medium text-ivory transition hover:bg-espresso-soft"
        >
          Track This Order
        </Link>

        {settings?.whatsappNumber ? (
          <a
            href={`https://wa.me/${settings.whatsappNumber}?text=${whatsappText}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-espresso transition hover:border-espresso"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp Us
          </a>
        ) : null}

        <Link
          href="/shop"
          className="rounded-md px-4 py-2 text-sm font-medium text-taupe transition hover:text-espresso"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}

export default function OrderSuccessPage(props: OrderSuccessProps) {
  return (
    <div className="px-4 py-10 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div className="mx-auto h-96 max-w-3xl animate-pulse rounded-xl bg-secondary/60" />
        }
      >
        <OrderSuccessContent {...props} />
      </Suspense>
    </div>
  );
}
