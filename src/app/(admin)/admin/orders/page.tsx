import { Suspense } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Banknote,
  ChevronLeft,
  ChevronRight,
  Clock,
  ShoppingBag,
  Users,
} from "lucide-react";
import { prisma } from "@/server/db/prisma";
import { requireStaff } from "@/server/auth/guards";
import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  OrdersFilterBar,
  type StatusTab,
} from "@/components/admin/order/orders-filter-bar";
import { OrderRowActions } from "@/components/admin/order/order-row-actions";

const PAGE_SIZE = 20;

const STATUS_CONFIG: Record<
  string,
  { label: string; badge: string; dot: string }
> = {
  PENDING_CONFIRMATION: {
    label: "Pending Confirmation",
    badge: "bg-amber-50 text-amber-800 border-amber-200/80",
    dot: "bg-amber-500",
  },
  CONFIRMED: {
    label: "Confirmed",
    badge: "bg-sky-50 text-sky-800 border-sky-200/80",
    dot: "bg-sky-500",
  },
  PACKED: {
    label: "Packed",
    badge: "bg-violet-50 text-violet-800 border-violet-200/80",
    dot: "bg-violet-500",
  },
  DISPATCHED: {
    label: "Dispatched",
    badge: "bg-indigo-50 text-indigo-800 border-indigo-200/80",
    dot: "bg-indigo-500",
  },
  DELIVERED: {
    label: "Delivered",
    badge: "bg-emerald-50 text-emerald-800 border-emerald-200/80",
    dot: "bg-emerald-500",
  },
  CANCELLED: {
    label: "Cancelled",
    badge: "bg-rose-50 text-rose-700 border-rose-200/80",
    dot: "bg-rose-500",
  },
  RETURNED: {
    label: "Returned",
    badge: "bg-stone-100 text-stone-700 border-stone-200",
    dot: "bg-stone-500",
  },
};

const TAB_ORDER = [
  "PENDING_CONFIRMATION",
  "CONFIRMED",
  "PACKED",
  "DISPATCHED",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
] as const;

interface OrdersPageProps {
  searchParams: Promise<{
    status?: string;
    q?: string;
    page?: string;
  }>;
}

function buildPageHref(page: number, status: string, q: string) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/admin/orders?${qs}` : "/admin/orders";
}

async function OrdersContent({ searchParams }: OrdersPageProps) {
  await requireStaff();

  const sp = await searchParams;
  const activeStatus =
    sp.status && TAB_ORDER.includes(sp.status.toUpperCase() as never)
      ? sp.status.toUpperCase()
      : "";
  const query = sp.q?.trim() ?? "";
  const currentPage = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  const where = {
    ...(activeStatus ? { orderStatus: activeStatus as never } : {}),
    ...(query
      ? {
          OR: [
            { orderNo: { contains: query, mode: "insensitive" as const } },
            { customerName: { contains: query, mode: "insensitive" as const } },
            { phone: { contains: query, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [
    statusCountsRaw,
    filteredTotal,
    orders,
    revenueAgg,
    uniquePhonesRaw,
    riskPhonesRaw,
  ] = await Promise.all([
    prisma.order.groupBy({
      by: ["orderStatus"],
      _count: { _all: true },
    }),
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        orderNo: true,
        customerName: true,
        phone: true,
        shippingName: true,
        total: true,
        orderStatus: true,
        createdAt: true,
        _count: { select: { items: true } },
      },
    }),
    prisma.order.aggregate({
      where: { orderStatus: { not: "CANCELLED" } },
      _sum: { total: true },
    }),
    prisma.order.groupBy({
      by: ["phone"],
    }),
    prisma.order.groupBy({
      by: ["phone"],
      where: { orderStatus: { in: ["CANCELLED", "RETURNED"] } },
      _count: { _all: true },
    }),
  ]);

  const countMap = new Map<string, number>();
  let totalAllOrders = 0;
  for (const row of statusCountsRaw) {
    countMap.set(row.orderStatus, row._count._all);
    totalAllOrders += row._count._all;
  }

  const pendingCount = countMap.get("PENDING_CONFIRMATION") ?? 0;
  const totalRevenue = revenueAgg._sum.total ?? 0;
  const uniqueCustomers = uniquePhonesRaw.length;
  const riskPhones = new Set(
    riskPhonesRaw.filter((r) => r._count._all >= 1).map((r) => r.phone),
  );

  const tabs: StatusTab[] = [
    { key: "", label: "All", count: totalAllOrders },
    ...TAB_ORDER.map((status) => ({
      key: status,
      label: STATUS_CONFIG[status].label,
      count: countMap.get(status) ?? 0,
    })),
  ];

  const totalPages = Math.max(1, Math.ceil(filteredTotal / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = filteredTotal === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(safePage * PAGE_SIZE, filteredTotal);

  return (
    <div className="space-y-6">
      {/* Header */}
      <header>
        <h1 className="font-sans text-2xl font-semibold tracking-tight text-espresso sm:text-3xl">
          Orders
        </h1>
        <p className="mt-1.5 text-sm text-taupe">
          Manage your Cash on Delivery orders and track their status.
        </p>
      </header>

      {/* 4 Real KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="rounded-2xl border-border bg-white shadow-none">
          <CardContent className="flex items-center gap-3.5 p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F5F2EE] text-espresso">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <p className="font-serif text-2xl font-semibold tabular-nums text-espresso">
                {totalAllOrders.toLocaleString()}
              </p>
              <p className="text-xs text-taupe">Total Orders</p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border bg-white shadow-none">
          <CardContent className="flex items-center gap-3.5 p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F5F2EE] text-espresso">
              <Banknote className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-serif text-2xl font-semibold tabular-nums text-espresso">
                {formatBDT(totalRevenue)}
              </p>
              <p className="text-xs text-taupe">Total Revenue</p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border bg-white shadow-none">
          <CardContent className="flex items-center gap-3.5 p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F5F2EE] text-espresso">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="font-serif text-2xl font-semibold tabular-nums text-espresso">
                {uniqueCustomers.toLocaleString()}
              </p>
              <p className="text-xs text-taupe">Unique Customers</p>
            </div>
          </CardContent>
        </Card>

        <Link href="/admin/orders?status=PENDING" className="block">
          <Card className="rounded-2xl border-border bg-white shadow-none transition hover:border-espresso/40">
            <CardContent className="flex items-center gap-3.5 p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <p className="font-serif text-2xl font-semibold tabular-nums text-espresso">
                  {pendingCount.toLocaleString()}
                </p>
                <p className="text-xs text-taupe">Pending Orders</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Filter Tabs & Search */}
      <OrdersFilterBar
        tabs={tabs}
        activeStatus={activeStatus}
        initialQuery={query}
      />

      {/* Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-border bg-white">
        <div className="overflow-x-auto">
          <Table className="min-w-205">
            <TableHeader>
              <TableRow className="bg-[#FAF9F7] hover:bg-[#FAF9F7]">
                <TableHead className="pl-5 text-[11px] font-semibold uppercase tracking-wider text-taupe">
                  Order
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-taupe">
                  Customer
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-taupe">
                  Zone
                </TableHead>
                <TableHead className="text-center text-[11px] font-semibold uppercase tracking-wider text-taupe">
                  Items
                </TableHead>
                <TableHead className="text-right text-[11px] font-semibold uppercase tracking-wider text-taupe">
                  Total
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-taupe">
                  Status
                </TableHead>
                <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-taupe">
                  Date
                </TableHead>
                <TableHead className="pr-5 text-right text-[11px] font-semibold uppercase tracking-wider text-taupe">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {orders.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="py-16 text-center text-sm text-taupe"
                  >
                    No orders found matching your filter.
                  </TableCell>
                </TableRow>
              ) : (
                orders.map((order) => {
                  const statusMeta =
                    STATUS_CONFIG[order.orderStatus] ??
                    STATUS_CONFIG.PENDING_CONFIRMATION;
                  const hasRisk = riskPhones.has(order.phone);

                  return (
                    <TableRow
                      key={order.id}
                      className="transition-colors hover:bg-[#FAF9F7]/70"
                    >
                      <TableCell className="pl-5 font-semibold tabular-nums text-espresso">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="hover:underline"
                        >
                          {order.orderNo}
                        </Link>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-espresso">
                            {order.customerName}
                          </span>
                          {hasRisk && (
                            <span
                              title="Prior cancelled or returned order with this phone"
                              className="inline-flex items-center text-rose-500"
                            >
                              <AlertTriangle className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </div>
                        <p className="text-xs tabular-nums text-taupe">
                          {order.phone}
                        </p>
                      </TableCell>

                      <TableCell className="text-sm text-taupe">
                        {order.shippingName}
                      </TableCell>

                      <TableCell className="text-center tabular-nums text-espresso">
                        {order._count.items}
                      </TableCell>

                      <TableCell className="text-right font-semibold tabular-nums text-espresso">
                        {formatBDT(order.total)}
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            "gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap",
                            statusMeta.badge,
                          )}
                        >
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              statusMeta.dot,
                            )}
                          />
                          {statusMeta.label}
                        </Badge>
                      </TableCell>

                      <TableCell className="whitespace-nowrap text-xs text-taupe">
                        {order.createdAt.toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </TableCell>

                      <TableCell className="pr-5">
                        <OrderRowActions
                          orderId={order.id}
                          orderNo={order.orderNo}
                          phone={order.phone}
                          currentStatus={order.orderStatus}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Pagination Footer */}
      {filteredTotal > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-taupe">
          <p>
            Showing{" "}
            <span className="font-medium text-espresso">
              {startIdx}–{endIdx}
            </span>{" "}
            of{" "}
            <span className="font-medium text-espresso">{filteredTotal}</span>{" "}
            orders
          </p>

          <div className="flex items-center gap-1.5">
            <Link
              href={buildPageHref(
                Math.max(1, safePage - 1),
                activeStatus,
                query,
              )}
              aria-disabled={safePage <= 1}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-white text-espresso transition hover:bg-surface",
                safePage <= 1 && "pointer-events-none opacity-40",
              )}
            >
              <ChevronLeft className="h-4 w-4" />
            </Link>

            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .slice(
                Math.max(0, safePage - 3),
                Math.min(totalPages, safePage + 2),
              )
              .map((page) => (
                <Link
                  key={page}
                  href={buildPageHref(page, activeStatus, query)}
                  className={cn(
                    "inline-flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 text-xs font-medium tabular-nums transition",
                    page === safePage
                      ? "border-[#19120D] bg-[#19120D] text-white"
                      : "border-border bg-white text-espresso hover:bg-surface",
                  )}
                >
                  {page}
                </Link>
              ))}

            <Link
              href={buildPageHref(
                Math.min(totalPages, safePage + 1),
                activeStatus,
                query,
              )}
              aria-disabled={safePage >= totalPages}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-white text-espresso transition hover:bg-surface",
                safePage >= totalPages && "pointer-events-none opacity-40",
              )}
            >
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminOrdersPage(props: OrdersPageProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-16 w-64 animate-pulse rounded-2xl bg-surface" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-2xl bg-surface"
              />
            ))}
          </div>
          <div className="h-96 animate-pulse rounded-2xl bg-surface" />
        </div>
      }
    >
      <OrdersContent {...props} />
    </Suspense>
  );
}
