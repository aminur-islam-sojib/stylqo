import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cacheLife, cacheTag } from "next/cache";
import type { Metadata } from "next";
import { prisma } from "@/server/db/prisma";
import { getProductsForGrid } from "@/server/services/product.service";
import { ProductGrid } from "@/components/store/Home/product-grid";
import { ProductGridSkeleton } from "@/components/store/Home/product-grid-skeleton";
import type { ProductSortOption } from "@/types/catalog";
import { ShopSortSelect } from "@/components/store/shop/shop-sort-select";

async function getCollectionBySlug(slug: string) {
  "use cache";
  cacheTag("collections", `collection-${slug}`);
  cacheLife("hours");

  return prisma.collection.findFirst({
    where: { slug, isActive: true },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      bannerKey: true,
    },
  });
}

interface CollectionPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sort?: string; page?: string }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollectionBySlug(slug);
  if (!collection) return { title: "Collection Not Found" };

  return {
    title: collection.name,
    description:
      collection.description ??
      `Explore the ${collection.name} collection at STYLQO. Cash on Delivery nationwide.`,
  };
}

async function CollectionContent({
  params,
  searchParams,
}: CollectionPageProps) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const collection = await getCollectionBySlug(slug);
  if (!collection) notFound();

  const sort: ProductSortOption =
    sp.sort === "price_asc" || sp.sort === "price_desc" ? sp.sort : "newest";
  const page = Math.max(1, Number(sp.page) || 1);

  const result = await getProductsForGrid({
    collectionSlug: collection.slug,
    sort,
    page,
    pageSize: 12,
  });

  const buildPageHref = (nextPage: number) => {
    const qs = new URLSearchParams();
    if (sort !== "newest") qs.set("sort", sort);
    if (nextPage > 1) qs.set("page", String(nextPage));
    const str = qs.toString();
    return str ? `/collection/${slug}?${str}` : `/collection/${slug}`;
  };

  return (
    <div>
      <header className="mb-8 border-b border-border pb-6">
        <div className="mb-2 flex items-center gap-2 text-xs text-taupe">
          <Link href="/shop" className="hover:text-espresso">
            Shop
          </Link>
          <span>/</span>
          <span className="text-espresso">{collection.name}</span>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-taupe">
              Collection
            </p>
            <h1 className="mt-1 font-serif text-4xl font-semibold text-espresso">
              {collection.name}
            </h1>
            {collection.description ? (
              <p className="mt-2 max-w-xl text-sm text-taupe">
                {collection.description}
              </p>
            ) : null}
          </div>

          <ShopSortSelect current={sort} />
        </div>
      </header>

      <ProductGrid
        products={result.items}
        emptyTitle={`No items in ${collection.name} yet`}
        clearHref="/shop"
      />

      {result.totalPages > 1 ? (
        <nav className="mt-10 flex items-center justify-center gap-2">
          {result.page > 1 ? (
            <Link
              href={buildPageHref(result.page - 1)}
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
              href={buildPageHref(result.page + 1)}
              className="rounded-md border border-border bg-card px-3 py-1.5 text-sm text-espresso hover:border-espresso"
            >
              Next
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}

export default function CollectionPage(props: CollectionPageProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Suspense fallback={<ProductGridSkeleton count={8} />}>
        <CollectionContent {...props} />
      </Suspense>
    </div>
  );
}
