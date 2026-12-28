import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { cacheLife, cacheTag } from "next/cache";
import { ArrowRight, Shirt } from "lucide-react";
import type { Metadata } from "next";
import { prisma } from "@/server/db/prisma";
import {
  getAvailableFilterOptions,
  getProductsForGrid,
} from "@/server/services/product.service";
import { formatBDT, getMediaUrl } from "@/lib/format";

import type { ProductSortOption } from "@/types/catalog";
import { ShopViewToggle } from "@/components/store/shop/shop-view-toggle";
import { ShopFilters } from "@/components/store/shop/shop-filters";
import { ShopSortSelect } from "@/components/store/shop/shop-sort-select";
import { ProductCard } from "@/components/store/Home/product-card";
import { ProductGridSkeleton } from "@/components/store/Home/product-grid-skeleton";

export const metadata: Metadata = {
  title: "Shop All",
  description:
    "Explore our complete collection of refined everyday apparel. Cash on Delivery nationwide.",
};

// Optional: drop transparent model PNGs in public/images/ and set paths here
const PROMO_MODEL_SRC: string | null = "/images/image.png"; // e.g., "/images/shop-promo-model.png"

async function getFilterCounts() {
  "use cache";
  cacheTag("categories", "collections", "products");
  cacheLife("minutes");

  const [categories, collections] = await Promise.all([
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: {
        name: true,
        slug: true,
        _count: { select: { products: { where: { status: "ACTIVE" } } } },
      },
    }),
    prisma.collection.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: {
        name: true,
        slug: true,
        _count: {
          select: {
            products: { where: { product: { status: "ACTIVE" } } },
          },
        },
      },
    }),
  ]);

  return {
    categories: categories.map((c) => ({
      name: c.name,
      slug: c.slug,
      count: c._count.products,
    })),
    collections: collections.map((c) => ({
      name: c.name,
      slug: c.slug,
      count: c._count.products,
    })),
  };
}

interface ShopSearchParams {
  q?: string;
  category?: string;
  collection?: string;
  size?: string;
  color?: string;
  sort?: string;
  view?: string;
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
  if (params.view === "list") qs.set("view", "list");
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
  const view: "grid" | "list" = sp.view === "list" ? "list" : "grid";
  const page = Math.max(1, Number(sp.page) || 1);

  const [result, counts, filterOptions] = await Promise.all([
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
    getFilterCounts(),
    getAvailableFilterOptions(),
  ]);

  const resultsTransitionKey = JSON.stringify([
    sp.q,
    sp.category,
    sp.collection,
    sp.size,
    sp.color,
    sort,
    view,
    page,
  ]);

  return (
    <div className="space-y-6">
      {/* Utility Bar: View Toggle / Mobile Filter + Sort */}
      <div className="sticky top-24 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-white/95 py-2 backdrop-blur">
        <div className="flex items-center gap-2.5">
          <ShopViewToggle current={view} />
          <div className="lg:hidden">
            <ShopFilters
              categories={counts.categories}
              collections={counts.collections}
              sizes={filterOptions.sizes}
              colors={filterOptions.colors}
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          {sp.q ? (
            <span className="hidden text-xs text-taupe sm:inline">
              {result.total} results for &ldquo;{sp.q}&rdquo;
            </span>
          ) : null}
          <ShopSortSelect current={sort} />
        </div>
      </div>

      {/* Main Split: Sidebar + Products */}
      <div className="flex flex-col gap-10 lg:flex-row lg:items-start">
        <div className="hidden w-60 shrink-0 self-start lg:sticky lg:top-40 lg:z-20 lg:block lg:max-h-[calc(100dvh-10rem)] lg:overflow-y-auto lg:overscroll-contain lg:pr-2">
          <ShopFilters
            categories={counts.categories}
            collections={counts.collections}
            sizes={filterOptions.sizes}
            colors={filterOptions.colors}
          />
        </div>

        <div className="min-w-0 flex-1">
          {result.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface/50 px-6 py-20 text-center motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300">
              <p className="font-serif text-2xl font-medium text-espresso">
                No products found
              </p>
              <p className="mt-2 max-w-sm text-sm text-taupe">
                Try adjusting your filters or browse our full collection.
              </p>
              <Link
                href="/shop"
                className="mt-5 inline-flex items-center rounded-md bg-espresso px-5 py-2.5 text-sm font-medium text-white transition hover:bg-espresso-soft"
              >
                Clear Filters
              </Link>
            </div>
          ) : view === "grid" ? (
            <div
              key={resultsTransitionKey}
              className="grid grid-cols-2 gap-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-300 sm:gap-6 md:grid-cols-3"
            >
              {result.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            /* List View */
            <div
              key={resultsTransitionKey}
              className="space-y-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-300"
            >
              {result.items.map((product) => {
                const hasDiscount =
                  typeof product.compareAtPrice === "number" &&
                  product.compareAtPrice > product.basePrice;
                return (
                  <Link
                    key={product.id}
                    href={`/product/${product.slug}`}
                    className="group flex gap-5 rounded-xl border border-border bg-white p-3 transition hover:border-espresso/40"
                  >
                    <div className="relative h-32 w-24 shrink-0 overflow-hidden rounded-lg bg-surface sm:h-36 sm:w-28">
                      {product.primaryImageKey ? (
                        <Image
                          src={getMediaUrl(product.primaryImageKey)}
                          alt={product.name}
                          fill
                          sizes="120px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-taupe/60">
                          <Shirt className="h-6 w-6" />
                        </div>
                      )}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col justify-center">
                      {product.categoryName ? (
                        <p className="text-[11px] uppercase tracking-wider text-taupe">
                          {product.categoryName}
                        </p>
                      ) : null}
                      <h3 className="mt-1 text-base font-medium text-espresso group-hover:underline">
                        {product.name}
                      </h3>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="text-sm font-semibold tabular-nums text-espresso">
                          {formatBDT(product.basePrice)}
                        </span>
                        {hasDiscount ? (
                          <span className="text-xs tabular-nums text-taupe line-through">
                            {formatBDT(product.compareAtPrice!)}
                          </span>
                        ) : null}
                      </div>
                      {product.swatches.length > 0 ? (
                        <div className="mt-2.5 flex items-center gap-1.5">
                          {product.swatches.slice(0, 5).map((sw) => (
                            <span
                              key={sw.color}
                              className="h-3 w-3 rounded-full border border-espresso/20"
                              style={{
                                backgroundColor: sw.colorHex ?? "#E8E6E3",
                              }}
                            />
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {result.totalPages > 1 ? (
            <nav
              aria-label="Pagination"
              className="mt-12 flex items-center justify-center gap-2"
            >
              {result.page > 1 ? (
                <Link
                  href={buildPageHref(sp, result.page - 1)}
                  className="rounded-md border border-border bg-white px-4 py-2 text-sm text-espresso hover:border-espresso"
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
                  className="rounded-md border border-border bg-white px-4 py-2 text-sm text-espresso hover:border-espresso"
                >
                  Next
                </Link>
              ) : null}
            </nav>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default function ShopPage({
  searchParams,
}: {
  searchParams: Promise<ShopSearchParams>;
}) {
  const SHOP_HERO_BG_SRC: string | null = "/images/Background.png"; // Set null for plain gradient
  const SHOP_HERO_MODEL_SRC: string | null = "images/Untitled Design (3).png"; // e.g., "/images/shop-hero-model.png"
  return (
    <div className="bg-white">
      {/* Top Editorial Hero Banner */}
      <section className="relative overflow-hidden border-border bg-white">
        {/* SEPARATE LOCKED BACKGROUND */}
        {SHOP_HERO_BG_SRC ? (
          <div
            className="pointer-events-none absolute inset-0 z-0"
            aria-hidden="true"
          >
            <Image
              src={SHOP_HERO_BG_SRC}
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover object-center"
            />
          </div>
        ) : (
          <div
            className="pointer-events-none absolute inset-0 z-0 bg-linear-to-br from-white via-[#FAF9F7] to-[#EFECE8]"
            aria-hidden="true"
          />
        )}

        {/* CONTENT LEFT + MODEL RIGHT (stacked on mobile) */}
        <div className="relative z-10 mx-auto flex max-w-7xl flex-col lg:min-h-120 lg:flex-row lg:items-stretch lg:justify-between lg:px-8">
          {/* LEFT: TEXT */}
          <div className="relative z-20 flex flex-col justify-center px-4 pt-12 pb-6 sm:px-6 lg:w-[50%] lg:px-0 lg:py-16">
            <div className="max-w-xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-espresso/75">
                Shop All
              </p>
              <h1 className="mt-3 capitalize font-serif text-4xl font-semibold leading-[1.05] tracking-tight text-espresso sm:text-5xl lg:text-6xl">
                Discover timeless style, all in one place.
              </h1>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-espresso/70 sm:text-base">
                Explore our complete collection of refined apparel, designed for
                every moment.
              </p>
              <span className="mt-6 block h-px w-12 bg-espresso/40" />
            </div>
          </div>

          {/* RIGHT: SEPARATE MODEL CUTOUT */}
          {SHOP_HERO_MODEL_SRC ? (
            <div className="relative h-75 w-full sm:h-85 lg:h-auto lg:w-[50%]">
              <div className="pointer-events-none absolute inset-x-0 bottom-0 top-2 flex items-end justify-center lg:top-4 lg:justify-end">
                <div className="relative h-full w-full max-w-105 lg:max-w-none">
                  <Image
                    src={SHOP_HERO_MODEL_SRC}
                    alt="STYLQO Shop Collection"
                    fill
                    priority
                    sizes="(max-width: 1024px) 90vw, 50vw"
                    className="object-contain object-bottom"
                  />
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Filters + Catalog Grid */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <Suspense fallback={<ProductGridSkeleton count={6} />}>
          <ShopContent searchParams={searchParams} />
        </Suspense>

        {/* Bottom New Arrivals Promo Banner */}
        <section className="pt-10">
          <div className="relative overflow-hidden rounded-2xl bg-linear-to-r from-[#F6F5F3] via-[#EFECE8] to-[#E5E0D9] px-8 py-14 text-white sm:px-14 sm:py-16   bg-[url('/images/image.png')] bg-cover bg-center bg-no-repeat">
            <div className="max-w-lg">
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-white/70">
                New Arrivals
              </p>
              <h2 className="mt-2 font-serif text-4xl font-semibold leading-[1.08] text-white sm:text-5xl">
                Step into
                <br />
                modern elegance.
              </h2>

              <Link
                href="/collection/new-arrivals"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-espresso px-6 py-3 text-sm font-medium text-white transition hover:bg-espresso-soft"
              >
                Shop New Arrivals
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
