import Link from "next/link";
import { AlertTriangle, Search } from "lucide-react";
import { prisma } from "@/server/db/prisma";
import { formatBDT } from "@/lib/format";
import { DEFAULT_PAGE_SIZE, ORDER_STATUS_LABELS } from "@/lib/constants";
import { OrderStatusBadge } from "@/components/admin/order-status-badge";
import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import { cn } from "@/lib/utils";

const ALL_STATUSES: OrderStatus[] = [
  "PENDING_CONFIRMATION",
  "CONFIRMED",
  "PACKED",
  "DISPATCHED",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
];

function isValidStatus(value: string | undefined): value is OrderStatus {
  return Boolean(value && ALL_STATUSES.includes(value as OrderStatus));
}

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const activeStatus = isValidStatus(sp.status) ? sp.status : undefined;
  const query = sp.q?.trim() ?? "";
  const page = Math.max(1, Number(sp.page) || 1);
  const skip = (page - 1) * DEFAULT_PAGE_SIZE;

  const where: Prisma.OrderWhereInput = {};
  if (activeStatus) {
    where.orderStatus = activeStatus;
  }
  if (query) {
    where.OR = [
      { orderNo: { contains: query, mode: "insensitive" } },
      { phone: { contains: query } },
      { customerName: { contains: query, mode: "insensitive" } },
    ];
  }

  const [orders, total, statusGroups] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: DEFAULT_PAGE_SIZE,
      select: {
        id: true,
        orderNo: true,
        customerName: true,
        phone: true,
        shippingName: true,
        total: true,
        orderStatus: true,
        paymentStatus: true,
        createdAt: true,
        items: { select: { qty: true } },
      },
    }),
    prisma.order.count({ where }),
    prisma.order.groupBy({
      by: ["orderStatus"],
      _count: { _all: true },
    }),
  ]);

  // One batched query to flag phones with prior CANCELLED / RETURNED orders
  const uniquePhones = Array.from(new Set(orders.map((o) => o.phone)));
  const riskGroups =
    uniquePhones.length > 0
      ? await prisma.order.groupBy({
          by: ["phone"],
          where: {
            phone: { in: uniquePhones },
            orderStatus: { in: ["CANCELLED", "RETURNED"] },
          },
          _count: { _all: true },
        })
      : [];

  const riskMap = new Map<string, number>();
  for (const row of riskGroups) {
    riskMap.set(row.phone, row._count._all);
  }

  const statusCountMap = new Map<OrderStatus, number>();
  let grandTotalCount = 0;
  for (const row of statusGroups) {
    statusCountMap.set(row.orderStatus, row._count._all);
    grandTotalCount += row._count._all;
  }

  const totalPages = Math.max(1, Math.ceil(total / DEFAULT_PAGE_SIZE));

  function buildHref(opts: {
    status?: OrderStatus;
    q?: string;
    page?: number;
  }) {
    const qs = new URLSearchParams();
    if (opts.status) qs.set("status", opts.status);
    if (opts.q) qs.set("q", opts.q);
    if (opts.page && opts.page > 1) qs.set("page", String(opts.page));
    const str = qs.toString();
    return str ? `/admin/orders?${str}` : "/admin/orders";
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-espresso">
            Orders
          </h1>
          <p className="text-sm text-taupe">
            Manage your Cash on Delivery confirmation and dispatch queue.
          </p>
        </div>

        <form
          action="/admin/orders"
          method="GET"
          className="relative flex gap-2"
        >
          {activeStatus ? (
            <input type="hidden" name="status" value={activeStatus} />
          ) : null}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe" />
            <input
              name="q"
              defaultValue={query}
              placeholder="Order #, phone, or name..."
              className="h-9 w-64 rounded-md border border-border bg-card pl-9 pr-3 text-sm text-espresso outline-none focus:border-espresso"
            />
          </div>
          <button
            type="submit"
            className="h-9 rounded-md bg-espresso px-3.5 text-xs font-medium text-ivory transition hover:bg-espresso-soft"
          >
            Search
          </button>
        </form>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <Link
          href={buildHref({ q: query || undefined })}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition",
            !activeStatus
              ? "border-espresso bg-espresso text-ivory"
              : "border-border bg-card text-espresso hover:border-espresso/50",
          )}
        >
          All
          <span className="opacity-75">({grandTotalCount})</span>
        </Link>

        {ALL_STATUSES.map((status) => {
          const count = statusCountMap.get(status) ?? 0;
          const active = activeStatus === status;
          return (
            <Link
              key={status}
              href={buildHref({ status, q: query || undefined })}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition",
                active
                  ? "border-espresso bg-espresso text-ivory"
                  : "border-border bg-card text-espresso hover:border-espresso/50",
              )}
            >
              {ORDER_STATUS_LABELS[status]}
              <span className="opacity-75">({count})</span>
            </Link>
          );
        })}
      </div>

      {/* Orders Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-secondary/40 text-xs uppercase tracking-wider text-taupe">
            <tr>
              <th className="px-4 py-3 font-medium">Order</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Zone</th>
              <th className="px-4 py-3 text-center font-medium">Items</th>
              <th className="px-4 py-3 text-right font-medium">Total</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {orders.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-12 text-center text-sm text-taupe"
                >
                  No orders found matching your filter.
                </td>
              </tr>
            ) : (
              orders.map((order) => {
                const itemCount = order.items.reduce((s, i) => s + i.qty, 0);
                const riskCount = riskMap.get(order.phone) ?? 0;

                return (
                  <tr
                    key={order.id}
                    className="transition hover:bg-secondary/25"
                  >
                    <td className="px-4 py-3.5 font-medium text-espresso">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="hover:underline"
                      >
                        {order.orderNo}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-espresso">
                        {order.customerName}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-taupe">
                        <span>{order.phone}</span>
                        {riskCount > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-medium text-rose-800">
                            <AlertTriangle className="h-3 w-3" />
                            {riskCount} prior cancel/return
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-taupe">
                      {order.shippingName}
                    </td>
                    <td className="px-4 py-3.5 text-center tabular-nums text-espresso">
                      {itemCount}
                    </td>
                    <td className="px-4 py-3.5 text-right font-medium tabular-nums text-espresso">
                      {formatBDT(order.total)}
                    </td>
                    <td className="px-4 py-3.5">
                      <OrderStatusBadge status={order.orderStatus} />
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs text-taupe">
                      {order.createdAt.toLocaleDateString("en-BD", {
                        month: "short",
                        day: "numeric",
                      })}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-2">
          {page > 1 ? (
            <Link
              href={buildHref({
                status: activeStatus,
                q: query || undefined,
                page: page - 1,
              })}
              className="rounded-md border border-border bg-card px-3 py-1.5 text-sm text-espresso hover:border-espresso"
            >
              Previous
            </Link>
          ) : null}
          <span className="px-3 text-sm text-taupe">
            Page {page} of {totalPages}
          </span>
          {page < totalPages ? (
            <Link
              href={buildHref({
                status: activeStatus,
                q: query || undefined,
                page: page + 1,
              })}
              className="rounded-md border border-border bg-card px-3 py-1.5 text-sm text-espresso hover:border-espresso"
            >
              Next
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
