import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  getActiveCategories,
  getAvailableFilterOptions,
  getFeaturedCollections,
  getProductsForGrid,
} from "@/server/services/product.service";
import { ProductGrid } from "@/components/store/Home/product-grid";
import { ProductGridSkeleton } from "@/components/store/Home/product-grid-skeleton";

import type { ProductSortOption } from "@/types/catalog";
import { ShopFilters } from "@/components/store/shop/shop-filters";
import { ShopSortSelect } from "@/components/store/shop/shop-sort-select";

export const metadata: Metadata = {
  title: "Shop All",
  description:
    "Browse all STYLQO essentials. Filter by category, collection, size, and color. Cash on Delivery nationwide.",
};

interface ShopSearchParams {
  q?: string;
  category?: string;
  collection?: string;
  size?: string;
  color?: string;
  sort?: string;
  page?: string;
}

function buildPageHref(params: ShopSearchParams, nextPage: number): string {
  const qs = new URLSearchParams();
  if (params.q) qs.set("q", params.q);
  if (params.category) qs.set("category", params.category);
  if (params.collection) qs.set("collection", params.collection);
  if (params.size) qs.set("size", params.size);
  if (params.color) qs.set("color", params.color);
  if (params.sort) qs.set("sort", params.sort);
  if (nextPage > 1) qs.set("page", String(nextPage));
  const str = qs.toString();
  return str ? `/shop?${str}` : "/shop";
}

async function ShopContent({
  searchParams,
}: {
  searchParams: Promise<ShopSearchParams>;
}) {
  const sp = await searchParams;
  const sort: ProductSortOption =
    sp.sort === "price_asc" || sp.sort === "price_desc" ? sp.sort : "newest";
  const page = Math.max(1, Number(sp.page) || 1);

  const [result, categories, collections, filterOptions] = await Promise.all([
    getProductsForGrid({
      q: sp.q,
      categorySlug: sp.category,
      collectionSlug: sp.collection,
      size: sp.size,
      color: sp.color,
      sort,
      page,
      pageSize: 12,
    }),
    getActiveCategories(),
    getFeaturedCollections(),
    getAvailableFilterOptions(),
  ]);

  return (
    <div className="flex flex-col gap-8 lg:flex-row">
      <div className="flex items-center justify-between gap-3 lg:block">
        <ShopFilters
          categories={categories.map((c) => ({ name: c.name, slug: c.slug }))}
          collections={collections.map((c) => ({ name: c.name, slug: c.slug }))}
          sizes={filterOptions.sizes}
          colors={filterOptions.colors}
        />
        <div className="lg:hidden">
          <ShopSortSelect current={sort} />
        </div>
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-5 hidden items-center justify-between lg:flex">
          <p className="text-sm text-taupe">
            {result.total} {result.total === 1 ? "product" : "products"}
            {sp.q ? ` for "${sp.q}"` : ""}
          </p>
          <ShopSortSelect current={sort} />
        </div>

        <ProductGrid products={result.items} clearHref="/shop" />

        {/* Pagination */}
        {result.totalPages > 1 ? (
          <nav
            aria-label="Pagination"
            className="mt-10 flex items-center justify-center gap-2"
          >
            {result.page > 1 ? (
              <Link
                href={buildPageHref(sp, result.page - 1)}
                className="rounded-md border border-border bg-card px-3 py-1.5 text-sm text-espresso hover:border-espresso"
              >
                Previous
              </Link>
            ) : null}

            <span className="px-3 text-sm text-taupe">
              Page {result.page} of {result.totalPages}
            </span>

            {result.page < result.totalPages ? (
              <Link
                href={buildPageHref(sp, result.page + 1)}
                className="rounded-md border border-border bg-card px-3 py-1.5 text-sm text-espresso hover:border-espresso"
              >
                Next
              </Link>
            ) : null}
          </nav>
        ) : null}
      </div>
    </div>
  );
}

export default function ShopPage({
  searchParams,
}: {
  searchParams: Promise<ShopSearchParams>;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 border-b border-border pb-6">
        <h1 className="font-serif text-4xl font-semibold text-espresso">
          Shop All
        </h1>
        <p className="mt-2 text-sm text-taupe">
          Refined everyday clothing—Cash on Delivery available nationwide.
        </p>
      </header>

      <Suspense fallback={<ProductGridSkeleton count={8} />}>
        <ShopContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
