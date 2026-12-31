import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import {
  ArrowRight,
  Banknote,
  Clock,
  Plus,
  ShoppingBag,
  Tag,
  TrendingUp,
  Users,
} from "lucide-react";
import { prisma } from "@/server/db/prisma";
import { requireStaff } from "@/server/auth/guards";
import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";
import { KpiSparkline } from "@/components/admin/Dashboard/kpi-sparkline";
import {
  SalesOverviewChart,
  type RangeKey,
  type SalesPoint,
} from "@/components/admin/Dashboard/sales-overview-chart";

const RANGE_DAYS: Record<RangeKey, number> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
  "1y": 365,
};

function getGreeting(): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Dhaka",
      hour: "numeric",
      hour12: false,
    }).format(new Date()),
  );
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function getStatusBadge(status: string) {
  const s = status.toUpperCase();
  if (s === "DELIVERED") return "bg-emerald-50 text-emerald-700";
  if (s === "DISPATCHED") return "bg-amber-50 text-amber-700";
  if (s === "CONFIRMED" || s === "PACKED") return "bg-sky-50 text-sky-700";
  if (s === "CANCELLED" || s === "RETURNED") return "bg-rose-50 text-rose-700";
  return "bg-violet-50 text-violet-700";
}

const DHAKA_DAY_FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Dhaka",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function toDhakaDateKey(date: Date): string {
  return DHAKA_DAY_FMT.format(date);
}

function formatStatusLabel(status: string) {
  return status
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  await requireStaff();

  const sp = await searchParams;
  const rawRange = sp.range?.toLowerCase() as RangeKey | undefined;
  const range: RangeKey = rawRange && rawRange in RANGE_DAYS ? rawRange : "30d";
  const days = RANGE_DAYS[range];

  await io();
  const now = new Date();
  const start = new Date(now);
  start.setDate(now.getDate() - (days - 1));
  start.setHours(0, 0, 0, 0);

  const prevStart = new Date(start);
  prevStart.setDate(start.getDate() - days);

  const [
    periodOrders,
    prevOrdersCount,
    prevRevenueAgg,
    pendingCount,
    uniqueCustomersRaw,
    recentOrders,
    topItems,
    lowStockCount,
  ] = await Promise.all([
    prisma.order.findMany({
      where: { createdAt: { gte: start } },
      select: {
        id: true,
        phone: true,
        orderStatus: true,
        total: true,
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.order.count({
      where: { createdAt: { gte: prevStart, lt: start } },
    }),
    prisma.order.aggregate({
      where: {
        createdAt: { gte: prevStart, lt: start },
        orderStatus: { notIn: ["CANCELLED", "RETURNED"] },
      },
      _sum: { total: true },
    }),
    prisma.order.count({
      where: { orderStatus: "PENDING_CONFIRMATION" },
    }),
    prisma.order.groupBy({
      by: ["phone"],
      where: { createdAt: { gte: start } },
    }),
    prisma.order.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        orderNo: true,
        customerName: true,
        orderStatus: true,
        total: true,
        createdAt: true,
        _count: { select: { items: true } },
      },
    }),
    prisma.orderItem.groupBy({
      by: ["productName"],
      where: {
        order: {
          createdAt: { gte: start },
          orderStatus: { notIn: ["CANCELLED", "RETURNED"] },
        },
      },
      _sum: { qty: true },
      orderBy: { _sum: { qty: "desc" } },
      take: 4,
    }),
    prisma.productVariant.count({
      where: { isActive: true, stockQty: { lte: 5 } },
    }),
  ]);

  // Totals (exclude cancelled and returned orders from net revenue)
  const nonCancelled = periodOrders.filter(
    (o) => o.orderStatus !== "CANCELLED" && o.orderStatus !== "RETURNED",
  );
  const totalOrders = periodOrders.length;
  const totalRevenue = nonCancelled.reduce((sum, o) => sum + o.total, 0);
  const uniqueCustomers = uniqueCustomersRaw.length;

  const prevRevenue = prevRevenueAgg._sum.total ?? 0;
  const ordersDelta =
    prevOrdersCount > 0
      ? Math.round(((totalOrders - prevOrdersCount) / prevOrdersCount) * 100)
      : null;
  const revenueDelta =
    prevRevenue > 0
      ? Math.round(((totalRevenue - prevRevenue) / prevRevenue) * 100)
      : null;

  // Build continuous chart series in Asia/Dhaka timezone
  const buckets = new Map<string, SalesPoint>();
  const customerBuckets = new Map<string, Set<string>>();
  const monthly = range === "1y";

  if (monthly) {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = toDhakaDateKey(d).slice(0, 7);
      buckets.set(key, {
        label: d.toLocaleDateString("en-US", {
          timeZone: "Asia/Dhaka",
          month: "short",
        }),
        revenue: 0,
        orders: 0,
      });
      customerBuckets.set(key, new Set<string>());
    }
    for (const o of nonCancelled) {
      const key = toDhakaDateKey(o.createdAt).slice(0, 7);
      const b = buckets.get(key);
      if (b) {
        b.revenue += o.total;
        b.orders += 1;
      }
      customerBuckets.get(key)?.add(o.phone);
    }
  } else {
    for (let i = 0; i < days; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = toDhakaDateKey(d);
      buckets.set(key, {
        label: d.toLocaleDateString("en-US", {
          timeZone: "Asia/Dhaka",
          month: "short",
          day: "numeric",
        }),
        revenue: 0,
        orders: 0,
      });
      customerBuckets.set(key, new Set<string>());
    }
    for (const o of nonCancelled) {
      const key = toDhakaDateKey(o.createdAt);
      const b = buckets.get(key);
      if (b) {
        b.revenue += o.total;
        b.orders += 1;
      }
      customerBuckets.get(key)?.add(o.phone);
    }
  }

  const chartData = Array.from(buckets.values());
  const revSpark = chartData.slice(-10).map((p) => ({ value: p.revenue }));
  const ordSpark = chartData.slice(-10).map((p) => ({ value: p.orders }));
  const custSpark = Array.from(customerBuckets.values())
    .slice(-10)
    .map((set) => ({ value: set.size }));

  return (
    <div className="space-y-6">
      {/* Greeting Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-espresso sm:text-3xl">
            {getGreeting()}!
          </h1>
          <p className="mt-1.5 text-sm text-taupe">
            Here&apos;s what&apos;s happening with your store today.
          </p>
        </div>

        <span className="inline-flex items-center rounded-full border border-border bg-white px-4 py-1.5 text-xs font-medium text-espresso">
          Last {range === "1y" ? "12 months" : `${days} days`}
        </span>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Total Orders */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-white p-5">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F5F2EE] text-espresso">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-sans text-3xl font-semibold tabular-nums text-espresso">
                {totalOrders.toLocaleString()}
              </p>
              <div className="flex items-center gap-1.5 text-xs text-taupe">
                <span>Total Orders</span>
                {ordersDelta !== null && (
                  <span
                    className={cn(
                      "font-semibold",
                      ordersDelta >= 0 ? "text-emerald-600" : "text-rose-600",
                    )}
                  >
                    {ordersDelta >= 0
                      ? `↑${ordersDelta}%`
                      : `↓${Math.abs(ordersDelta)}%`}
                  </span>
                )}
              </div>
            </div>
          </div>
          <KpiSparkline id="orders" data={ordSpark} color="#10B981" />
        </div>

        {/* Total Revenue (non-cancelled) */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-white p-5">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F5F2EE] text-espresso">
              <Banknote className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-sans text-3xl font-semibold tabular-nums text-espresso">
                {formatBDT(totalRevenue)}
              </p>
              <div className="flex items-center gap-1.5 text-xs text-taupe">
                <span>Revenue</span>
                {revenueDelta !== null && (
                  <span
                    className={cn(
                      "font-semibold",
                      revenueDelta >= 0 ? "text-emerald-600" : "text-rose-600",
                    )}
                  >
                    {revenueDelta >= 0
                      ? `↑${revenueDelta}%`
                      : `↓${Math.abs(revenueDelta)}%`}
                  </span>
                )}
              </div>
            </div>
          </div>
          <KpiSparkline id="revenue" data={revSpark} color="#10B981" />
        </div>

        {/* Unique Customers */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-white p-5">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F5F2EE] text-espresso">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-sans text-3xl font-semibold tabular-nums text-espresso">
                {uniqueCustomers.toLocaleString()}
              </p>
              <p className="text-xs text-taupe">Unique Customers</p>
            </div>
          </div>
          <KpiSparkline id="customers" data={custSpark} color="#2E160A" />
        </div>

        {/* Pending Orders (clickable) */}
        <Link
          href="/admin/orders?status=PENDING_CONFIRMATION"
          className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-white p-5 transition hover:border-espresso/40"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700">
              <Clock className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-sans text-3xl font-semibold tabular-nums text-espresso">
                {pendingCount.toLocaleString()}
              </p>
              <p className="text-xs text-taupe">Pending Orders</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-taupe" />
        </Link>
      </div>

      {/* Main Row: Sales Chart + Recent Orders */}
      <div className="grid gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <SalesOverviewChart data={chartData} range={range} />
        </div>

        <section className="rounded-2xl border border-border bg-white p-5 sm:p-6 xl:col-span-4">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-sans text-2xl font-semibold text-espresso">
              Recent Orders
            </h2>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-medium text-taupe transition hover:text-espresso"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="py-10 text-center text-sm text-taupe">
              No orders yet.
            </p>
          ) : (
            <ul className="divide-y divide-border/70">
              {recentOrders.map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="flex items-center justify-between gap-3 py-3.5 transition hover:opacity-80"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-espresso">
                        #{order.orderNo}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-taupe">
                        {order.createdAt.toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        · {order._count.items}{" "}
                        {order._count.items === 1 ? "item" : "items"}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                          getStatusBadge(order.orderStatus),
                        )}
                      >
                        {formatStatusLabel(order.orderStatus)}
                      </span>
                      <span className="min-w-16 text-right text-sm font-semibold tabular-nums text-espresso">
                        {formatBDT(order.total)}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Bottom Row: Top Selling Products + Dark Espresso Quick Actions */}
      <div className="grid gap-6 xl:grid-cols-12">
        <section className="rounded-2xl border border-border bg-white p-5 sm:p-6 xl:col-span-8">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-sans text-2xl font-semibold text-espresso">
              Top Selling Products
            </h2>
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-1 text-xs font-medium text-taupe transition hover:text-espresso"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {topItems.length === 0 ? (
            <p className="py-10 text-center text-sm text-taupe">
              Sales data will appear here after your first orders.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {topItems.map((item) => (
                <div
                  key={item.productName}
                  className="overflow-hidden rounded-xl border border-border bg-white"
                >
                  <div className="flex aspect-square items-center justify-center bg-surface p-4 text-center">
                    <ShoppingBag className="h-8 w-8 text-taupe/40" />
                  </div>
                  <div className="p-3 text-center">
                    <p className="truncate text-xs font-medium text-espresso">
                      {item.productName}
                    </p>
                    <p className="mt-1 text-xs font-semibold tabular-nums text-taupe">
                      {item._sum.qty ?? 0} sold
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Dark Espresso Quick Actions Card */}
        <section className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-[#19120D] p-6 text-white xl:col-span-4">
          <TrendingUp
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-6 -right-6 h-40 w-40 text-white/6"
          />

          <div className="relative">
            <h2 className="font-sans text-3xl font-semibold leading-tight">
              Keep Growing with STYLQO
            </h2>
            <p className="mt-2 text-sm text-white/65">
              {lowStockCount > 0
                ? `${lowStockCount} active variants are at 5 or fewer in stock.`
                : "Everything is stocked and ready for today's orders."}
            </p>
          </div>

          <div className="relative mt-6 flex flex-wrap gap-2.5">
            <Link
              href="/admin/products/new"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#19120D] transition hover:bg-white/90"
            >
              <Plus className="h-3.5 w-3.5" />
              New Product
            </Link>
            <Link
              href="/admin/coupons"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/8 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/15"
            >
              <Tag className="h-3.5 w-3.5" />
              Coupons
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-20 w-72 animate-pulse rounded-2xl bg-surface" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-2xl bg-surface"
              />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-2xl bg-surface" />
        </div>
      }
    >
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}
