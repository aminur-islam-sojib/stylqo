import Link from "next/link";
import { AlertCircle, ArrowRight } from "lucide-react";
import { prisma } from "@/server/db/prisma";
import { formatBDT } from "@/lib/format";
import { OrderStatusBadge } from "@/components/admin/order-status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AdminOverviewPage() {
  const [
    activeProducts,
    pendingCodOrders,
    deliveredStats,
    lowStockCount,
    recentOrders,
    lowStockVariants,
  ] = await Promise.all([
    prisma.product.count({ where: { status: "ACTIVE" } }),
    prisma.order.count({ where: { orderStatus: "PENDING_CONFIRMATION" } }),
    prisma.order.aggregate({
      where: { orderStatus: "DELIVERED" },
      _sum: { total: true },
      _count: { _all: true },
    }),
    prisma.productVariant.count({
      where: {
        isActive: true,
        stockQty: { lte: 5 },
        product: { status: "ACTIVE" },
      },
    }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        orderNo: true,
        customerName: true,
        total: true,
        orderStatus: true,
        createdAt: true,
      },
    }),
    prisma.productVariant.findMany({
      where: {
        isActive: true,
        stockQty: { lte: 5 },
        product: { status: "ACTIVE" },
      },
      orderBy: { stockQty: "asc" },
      take: 6,
      select: {
        id: true,
        sku: true,
        size: true,
        color: true,
        stockQty: true,
        product: { select: { id: true, name: true } },
      },
    }),
  ]);

  const stats = [
    {
      label: "Pending Confirmation",
      value: String(pendingCodOrders),
      sub: "Awaiting call-to-confirm",
    },
    {
      label: "Delivered Revenue",
      value: formatBDT(deliveredStats._sum.total ?? 0),
      sub: `${deliveredStats._count._all} delivered order(s)`,
    },
    {
      label: "Active Products",
      value: String(activeProducts),
      sub: "Live on storefront",
    },
    {
      label: "Low Stock Variants",
      value: String(lowStockCount),
      sub: "5 or fewer remaining",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-espresso">
          Overview
        </h1>
        <p className="text-sm text-taupe">
          Daily snapshot of STYLQO orders, revenue, and inventory alerts.
        </p>
      </div>

      {/* Actionable Pending Alert */}
      {pendingCodOrders > 0 ? (
        <Link
          href="/admin/orders?status=PENDING_CONFIRMATION"
          className="flex items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-sm text-amber-900 transition hover:bg-amber-100/70"
        >
          <span className="inline-flex items-center gap-2.5 font-medium">
            <AlertCircle className="h-4 w-4 shrink-0" />
            You have {pendingCodOrders} COD order
            {pendingCodOrders > 1 ? "s" : ""} waiting for confirmation.
          </span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </Link>
      ) : null}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-taupe">
                {stat.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tabular-nums text-espresso">
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-taupe">{stat.sub}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Orders */}
        <section className="rounded-xl border border-border bg-card p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-espresso">
              Recent Orders
            </h2>
            <Link
              href="/admin/orders"
              className="text-xs font-medium text-taupe hover:text-espresso"
            >
              View all
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="py-8 text-center text-sm text-taupe">
              No orders yet.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {recentOrders.map((order) => (
                <Link
                  key={order.id}
                  href={`/admin/orders/${order.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 transition hover:bg-secondary/20"
                >
                  <div>
                    <p className="text-sm font-semibold text-espresso">
                      {order.orderNo}
                    </p>
                    <p className="text-xs text-taupe">{order.customerName}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <OrderStatusBadge status={order.orderStatus} />
                    <span className="w-20 text-right text-sm font-medium tabular-nums text-espresso">
                      {formatBDT(order.total)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Low Stock Alert List */}
        <section className="rounded-xl border border-border bg-card p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-espresso">
              Low Stock Alerts
            </h2>
            <Link
              href="/admin/products"
              className="text-xs font-medium text-taupe hover:text-espresso"
            >
              Catalog
            </Link>
          </div>

          {lowStockVariants.length === 0 ? (
            <p className="py-8 text-center text-sm text-taupe">
              All active variants are well stocked.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {lowStockVariants.map((variant) => (
                <Link
                  key={variant.id}
                  href={`/admin/products/${variant.product.id}`}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm transition hover:bg-secondary/20"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-espresso">
                      {variant.product.name}
                    </p>
                    <p className="text-xs text-taupe">
                      {variant.color} / {variant.size} · {variant.sku}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${
                      variant.stockQty === 0
                        ? "bg-rose-100 text-rose-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {variant.stockQty} left
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
