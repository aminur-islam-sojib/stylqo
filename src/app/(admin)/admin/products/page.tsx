import Link from "next/link";
import Image from "next/image";
import { Plus, Search, Shirt } from "lucide-react";
import { prisma } from "@/server/db/prisma";
import { requireStaff } from "@/server/auth/guards";
import { formatBDT, getMediaUrl } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Prisma, ProductStatus } from "@/generated/prisma/client";

const STATUS_BADGE: Record<ProductStatus, string> = {
  ACTIVE: "bg-emerald-100 text-emerald-800 border-emerald-200",
  DRAFT: "bg-amber-100 text-amber-800 border-amber-200",
  ARCHIVED: "bg-stone-200 text-stone-700 border-stone-300",
};

export const instant = false;

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  await requireStaff();

  const sp = await searchParams;
  const query = sp.q?.trim() ?? "";
  const statusFilter =
    sp.status === "ACTIVE" || sp.status === "DRAFT" || sp.status === "ARCHIVED"
      ? sp.status
      : undefined;

  const where: Prisma.ProductWhereInput = {};
  if (statusFilter) where.status = statusFilter;
  if (query) {
    where.OR = [
      { name: { contains: query, mode: "insensitive" } },
      { slug: { contains: query, mode: "insensitive" } },
    ];
  }

  const products = await prisma.product.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      category: { select: { name: true } },
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        take: 1,
        select: { objectKey: true },
      },
      variants: {
        where: { isActive: true },
        select: { stockQty: true },
      },
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-sans text-3xl font-semibold text-espresso">
            Products
          </h1>
          <p className="text-sm text-taupe">
            Manage clothing items, variants, pricing, and stock.
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-espresso px-4 text-xs font-medium text-ivory transition hover:bg-espresso-soft"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </Link>
      </div>

      {/* Search & Status Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {["ALL", "ACTIVE", "DRAFT", "ARCHIVED"].map((st) => {
            const active =
              (st === "ALL" && !statusFilter) || st === statusFilter;
            const href =
              st === "ALL"
                ? query
                  ? `/admin/products?q=${encodeURIComponent(query)}`
                  : "/admin/products"
                : `/admin/products?status=${st}${query ? `&q=${encodeURIComponent(query)}` : ""}`;
            return (
              <Link
                key={st}
                href={href}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition",
                  active
                    ? "border-espresso bg-espresso text-ivory"
                    : "border-border bg-card text-espresso hover:border-espresso/50",
                )}
              >
                {st === "ALL"
                  ? "All"
                  : st.charAt(0) + st.slice(1).toLowerCase()}
              </Link>
            );
          })}
        </div>

        <form action="/admin/products" method="GET" className="flex gap-2">
          {statusFilter ? (
            <input type="hidden" name="status" value={statusFilter} />
          ) : null}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe" />
            <input
              name="q"
              defaultValue={query}
              placeholder="Search products..."
              className="h-9 w-56 rounded-md border border-border bg-card pl-9 pr-3 text-sm text-espresso outline-none focus:border-espresso"
            />
          </div>
          <button
            type="submit"
            className="h-9 rounded-md border border-border bg-card px-3 text-xs font-medium text-espresso hover:border-espresso"
          >
            Search
          </button>
        </form>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-secondary/40 text-xs uppercase tracking-wider text-taupe">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 text-right font-medium">Price</th>
              <th className="px-4 py-3 text-center font-medium">Stock</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {products.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-12 text-center text-sm text-taupe"
                >
                  No products found.
                </td>
              </tr>
            ) : (
              products.map((product) => {
                const totalStock = product.variants.reduce(
                  (s, v) => s + v.stockQty,
                  0,
                );
                const imgKey = product.images[0]?.objectKey;

                return (
                  <tr key={product.id} className="hover:bg-secondary/25">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded bg-secondary/60">
                          {imgKey ? (
                            <Image
                              src={getMediaUrl(imgKey)}
                              alt={product.name}
                              fill
                              sizes="40px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-taupe/70">
                              <Shirt className="h-4 w-4" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-espresso">
                            {product.name}
                          </p>
                          <p className="text-xs text-taupe">
                            {product.variants.length} variant(s)
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-taupe">
                      {product.category?.name ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums text-espresso">
                      {formatBDT(product.basePrice)}
                    </td>
                    <td className="px-4 py-3 text-center tabular-nums">
                      <span
                        className={cn(
                          "text-xs font-medium",
                          totalStock === 0
                            ? "text-rose-700"
                            : totalStock <= 5
                              ? "text-amber-700"
                              : "text-espresso",
                        )}
                      >
                        {totalStock}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium",
                          STATUS_BADGE[product.status],
                        )}
                      >
                        {product.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="text-xs font-medium text-espresso underline underline-offset-4 hover:text-espresso-soft"
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
