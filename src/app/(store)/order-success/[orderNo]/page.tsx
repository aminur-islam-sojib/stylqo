import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Check,
  MessageCircle,
  PhoneCall,
  ShoppingBag,
  Truck,
} from "lucide-react";
import type { Metadata } from "next";
import { prisma } from "@/server/db/prisma";
import { formatBDT } from "@/lib/format";
import { getCurrentUser } from "@/server/auth/guards";
import { hasOrderReceiptCookie } from "@/server/auth/order-receipt";
import { PrintButton } from "@/components/store/Checkout/print-button";

export const metadata: Metadata = {
  title: "Order Confirmed",
  robots: { index: false, follow: false },
};

interface OrderSuccessProps {
  params: Promise<{ orderNo: string }>;
}

async function OrderSuccessContent({ params }: OrderSuccessProps) {
  const { orderNo } = await params;
  const normalizedOrderNo = orderNo.trim().toUpperCase();

  const [hasReceipt, currentUser, order, settings] = await Promise.all([
    hasOrderReceiptCookie(normalizedOrderNo),
    getCurrentUser(),
    prisma.order.findUnique({
      where: { orderNo: normalizedOrderNo },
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

  const isOwner = Boolean(currentUser && order.userId === currentUser.id);
  const isStaff =
    currentUser?.role === "ADMIN" || currentUser?.role === "STAFF";
  if (!hasReceipt && !isOwner && !isStaff) {
    notFound();
  }

  const whatsappText = encodeURIComponent(
    `Hi STYLQO! I just placed order ${order.orderNo}.`,
  );

  const formattedDate = order.createdAt.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* =======================================================
          NEW SPLIT-EDITORIAL GREENISH SUCCESS HERO (hidden on print)
          ======================================================= */}
      <section className="relative overflow-hidden rounded-3xl border border-emerald-200/80 bg-linear-to-br from-[#ECFDF3] via-[#F4FBF7] to-white p-6 shadow-[0_8px_30px_rgba(16,185,129,0.06)] sm:p-9 print:hidden">
        {/* Soft decorative radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-emerald-200/40 blur-3xl"
        />

        <div className="relative grid gap-8 lg:grid-cols-12 lg:items-center">
          {/* Left: Confirmation Message + Mini Progress Strip */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/60 bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-800 backdrop-blur-sm">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-white">
                <Check className="h-2.5 w-2.5" strokeWidth={3} />
              </span>
              Order Confirmed
            </div>

            <h1 className="mt-5 font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-espresso sm:text-5xl">
              Thank you, {order.customerName}!
            </h1>

            <p className="mt-5 max-w-md text-sm leading-relaxed text-espresso/75">
              Order{" "}
              <span className="font-semibold text-emerald-900">
                #{order.orderNo}
              </span>{" "}
              is locked in. We&apos;ll call{" "}
              <span className="font-medium text-espresso">{order.phone}</span>{" "}
              shortly to confirm before dispatch.
            </p>

            {/* 3-Step Visual Order Progress */}
            <ol className="mt-7 flex items-center gap-2 sm:gap-3">
              <li className="flex items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xs">
                  <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                </span>
                <span className="text-xs font-semibold text-emerald-950">
                  Placed
                </span>
              </li>

              <span className="h-px flex-1 bg-emerald-300/80" />

              <li className="flex items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-emerald-400 bg-emerald-100 text-emerald-800">
                  <PhoneCall className="h-3.5 w-3.5" />
                </span>
                <span className="text-xs font-medium text-emerald-900/90">
                  Confirming
                </span>
              </li>

              <span className="h-px flex-1 border-t border-dashed border-emerald-200" />

              <li className="flex items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-white text-emerald-700/70">
                  <Truck className="h-3.5 w-3.5" />
                </span>
                <span className="text-xs text-taupe">Delivery</span>
              </li>
            </ol>
          </div>

          {/* Right: Frosted COD Summary & Primary Actions */}
          <div className="rounded-2xl border border-emerald-200/75 bg-white/90 p-5 shadow-xs backdrop-blur-sm sm:p-6 lg:col-span-5">
            <div className="flex items-start justify-between gap-3 border-b border-emerald-100 pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-800">
                  Pay on Delivery
                </p>
                <p className="mt-1 text-3xl font-semibold tabular-nums text-espresso">
                  {formatBDT(order.total)}
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800 border border-emerald-200/80">
                COD
              </span>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-taupe">
              {order.shippingName} • Keep exact cash ready when your parcel
              arrives.
            </p>

            <div className="mt-5 space-y-2.5">
              <Link
                href={`/track-order?orderNo=${encodeURIComponent(order.orderNo)}`}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-800 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-900"
              >
                Track This Order
                <ArrowRight className="h-4 w-4" />
              </Link>

              <div className="flex items-center gap-2">
                <div className="flex-1 [&_button]:w-full [&_button]:justify-center">
                  <PrintButton />
                </div>

                {settings?.whatsappNumber ? (
                  <a
                    href={`https://wa.me/${settings.whatsappNumber.replace(/\D/g, "")}?text=${whatsappText}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp Support"
                    className="inline-flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50/70 text-emerald-800 transition hover:border-emerald-400 hover:bg-emerald-100/70"
                  >
                    <MessageCircle className="h-4 w-4" />
                  </a>
                ) : null}
              </div>
            </div>

            <div className="mt-4 text-center">
              <Link
                href="/shop"
                className="text-xs font-medium text-taupe underline-offset-4 transition hover:text-espresso hover:underline"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* =======================================================
          DOWNLOADABLE / PRINTABLE INVOICE (unchanged)
          ======================================================= */}
      <article
        className="mx-auto max-w-3xl relative overflow-hidden rounded-2xl border border-border bg-white shadow-[0_1px_3px_rgba(0,0,0,0.03)] print:max-w-none print:overflow-visible print:rounded-none print:border-0 print:shadow-none"
        style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}
      >
        <div className="px-6 pt-8 pb-12 sm:px-12 sm:pt-12 sm:pb-16">
          {/* Header Row */}
          <div className="flex flex-wrap items-start justify-between gap-6 border-b border-border/80 pb-7">
            <p className="font-serif text-3xl font-medium tracking-[0.22em] text-espresso sm:text-4xl">
              STYLQO
            </p>

            <div className="text-left sm:text-right">
              <h2 className="text-lg font-semibold text-espresso sm:text-xl">
                Order Invoice
              </h2>
              <p className="mt-1 text-sm font-medium tabular-nums text-espresso">
                #{order.orderNo}
              </p>
              <p className="mt-0.5 text-xs text-taupe">{formattedDate}</p>
            </div>
          </div>

          {/* Bill To / Order Details */}
          <div className="mt-8 grid gap-6 sm:grid-cols-2 sm:gap-8">
            <div className="space-y-1 text-sm">
              <p className="mb-2 text-sm font-semibold text-espresso">
                Bill To
              </p>
              <p className="font-medium text-espresso">{order.customerName}</p>
              <p className="tabular-nums text-taupe">{order.phone}</p>
              {[order.area, order.district].filter(Boolean).length > 0 ? (
                <p className="text-taupe">
                  {[order.area, order.district].filter(Boolean).join(", ")}
                </p>
              ) : null}
              <p className="max-w-xs leading-relaxed text-taupe">
                {order.address}
              </p>
            </div>

            <div className="space-y-1.5 text-sm">
              <p className="mb-2 text-sm font-semibold text-espresso">
                Order Details
              </p>
              <p className="text-taupe">
                Payment Method:{" "}
                <span className="font-medium text-espresso">
                  Cash on Delivery
                </span>
              </p>
              <p className="text-taupe">
                Delivery Zone:{" "}
                <span className="font-medium text-espresso">
                  {order.shippingName}
                </span>
              </p>
              {order.couponCode ? (
                <p className="text-taupe">
                  Coupon:{" "}
                  <span className="font-medium text-espresso">
                    {order.couponCode}
                  </span>
                </p>
              ) : null}
            </div>
          </div>

          {/* Items Table */}
          <div className="mt-9">
            <div className="grid grid-cols-12 items-center rounded-lg bg-[#F2F2F2] px-4 py-3 text-xs font-semibold text-espresso">
              <div className="col-span-6 sm:col-span-7">Item</div>
              <div className="col-span-2 text-center sm:col-span-1">Qty</div>
              <div className="col-span-2 text-right">Price</div>
              <div className="col-span-2 text-right">Total</div>
            </div>

            <ul className="divide-y divide-border/70">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="grid grid-cols-12 items-center gap-2 px-4 py-5 text-sm"
                >
                  <div className="col-span-6 flex items-center gap-3.5 pr-2 sm:col-span-7">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface sm:h-14 sm:w-14">
                      <ShoppingBag className="h-5 w-5 text-taupe/50" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-espresso">
                        {item.productName}
                      </p>
                      <p className="mt-0.5 text-xs text-taupe">
                        {[item.color, item.size].filter(Boolean).join(" / ")}
                      </p>
                    </div>
                  </div>

                  <div className="col-span-2 text-center tabular-nums text-espresso sm:col-span-1">
                    {item.qty}
                  </div>
                  <div className="col-span-2 text-right tabular-nums text-espresso">
                    {formatBDT(item.unitPrice)}
                  </div>
                  <div className="col-span-2 text-right font-medium tabular-nums text-espresso">
                    {formatBDT(item.lineTotal)}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Totals Breakdown */}
          <div className="mt-2 border-t border-border/80 pt-4 text-sm">
            <div className="space-y-3 px-4">
              <div className="flex items-center justify-between">
                <span className="text-taupe">Subtotal</span>
                <span className="font-medium tabular-nums text-espresso">
                  {formatBDT(order.subtotal)}
                </span>
              </div>

              {order.discountTotal > 0 ? (
                <div className="flex items-center justify-between text-emerald-700">
                  <span>
                    Discount
                    {order.couponCode ? ` (${order.couponCode})` : ""}
                  </span>
                  <span className="font-medium tabular-nums">
                    −{formatBDT(order.discountTotal)}
                  </span>
                </div>
              ) : null}

              <div className="flex items-center justify-between">
                <span className="text-taupe">
                  Delivery ({order.shippingName})
                </span>
                <span className="font-medium tabular-nums text-espresso">
                  {order.deliveryFee === 0
                    ? "FREE"
                    : formatBDT(order.deliveryFee)}
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-lg bg-[#EFEFEF] px-4 py-3.5 text-base font-semibold text-espresso">
              <span>Total (COD)</span>
              <span className="tabular-nums">{formatBDT(order.total)}</span>
            </div>
          </div>

          {/* Thank You Note */}
          <div className="mt-10 border-b border-border/80 pb-8">
            <p className="text-sm font-semibold text-espresso">
              Thank you for shopping with STYLQO!
            </p>
            <p className="mt-1 text-xs text-taupe">
              We truly appreciate your trust and support.
            </p>
          </div>

          {/* Invoice Footer */}
          <div className="mt-7 flex flex-wrap items-end justify-between gap-4 text-xs">
            <div>
              <p className="font-serif text-base font-semibold tracking-[0.2em] text-espresso">
                STYLQO
              </p>
              <p className="mt-1 text-taupe">www.stylqo.com</p>
            </div>

            <div className="text-left sm:text-right">
              <p className="font-semibold text-espresso">Need help?</p>
              <p className="mt-1 text-taupe">
                {settings?.supportPhone || "support@stylqo.com"}
              </p>
            </div>
          </div>
        </div>

        {/* Subtle Bottom Arch Accent */}
        <svg
          viewBox="0 0 800 56"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="block h-10 w-full fill-[#F2F2F2]"
        >
          <path d="M0,56 Q400,-18 800,56 Z" />
        </svg>
      </article>
    </div>
  );
}

export default function OrderSuccessPage(props: OrderSuccessProps) {
  return (
    <div className="px-4 py-10 sm:px-6 lg:px-8 print:p-0">
      <Suspense
        fallback={
          <div className="mx-auto h-170 max-w-4xl animate-pulse rounded-3xl bg-emerald-50/70" />
        }
      >
        <OrderSuccessContent {...props} />
      </Suspense>
    </div>
  );
}
