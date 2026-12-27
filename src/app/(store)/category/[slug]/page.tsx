import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  getActiveCategories,
  getProductsForGrid,
} from "@/server/services/product.service";
import { ProductGrid } from "@/components/store/Home/product-grid";
import { ProductGridSkeleton } from "@/components/store/Home/product-grid-skeleton";
import type { ProductSortOption } from "@/types/catalog";
import { ShopSortSelect } from "@/components/store/shop/shop-sort-select";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sort?: string; page?: string }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const categories = await getActiveCategories();
  const category = categories.find((c) => c.slug === slug);
  if (!category) return { title: "Category Not Found" };

  return {
    title: category.name,
    description:
      category.description ??
      `Shop ${category.name} at STYLQO. Cash on Delivery nationwide in Bangladesh.`,
  };
}

async function CategoryContent({ params, searchParams }: CategoryPageProps) {
  const [{ slug }, sp, categories] = await Promise.all([
    params,
    searchParams,
    getActiveCategories(),
  ]);

  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();

  const parentCategory = category.parentId
    ? (categories.find((c) => c.id === category.parentId) ?? null)
    : null;

  // Subcategories to display as quick filter pills
  const pillGroupParentId = category.parentId ?? category.id;
  const pillParent = categories.find((c) => c.id === pillGroupParentId) ?? null;
  const siblingSubcategories = categories.filter(
    (c) => c.parentId === pillGroupParentId,
  );

  const sort: ProductSortOption =
    sp.sort === "price_asc" || sp.sort === "price_desc" ? sp.sort : "newest";
  const page = Math.max(1, Number(sp.page) || 1);

  const result = await getProductsForGrid({
    categorySlug: category.slug,
    sort,
    page,
    pageSize: 12,
  });

  const buildPageHref = (nextPage: number) => {
    const qs = new URLSearchParams();
    if (sort !== "newest") qs.set("sort", sort);
    if (nextPage > 1) qs.set("page", String(nextPage));
    const str = qs.toString();
    return str ? `/category/${slug}?${str}` : `/category/${slug}`;
  };

  return (
    <div>
      <header className="mb-8 border-b border-border pb-6">
        <div className="mb-2 flex items-center gap-2 text-xs text-taupe">
          <Link href="/shop" className="hover:text-espresso">
            Shop
          </Link>
          {parentCategory ? (
            <>
              <span>/</span>
              <Link
                href={`/category/${parentCategory.slug}`}
                className="hover:text-espresso"
              >
                {parentCategory.name}
              </Link>
            </>
          ) : null}
          <span>/</span>
          <span className="text-espresso">{category.name}</span>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-4xl font-semibold text-espresso">
              {category.name}
            </h1>
            {category.description ? (
              <p className="mt-2 max-w-xl text-sm text-taupe">
                {category.description}
              </p>
            ) : null}
          </div>

          <ShopSortSelect current={sort} />
        </div>

        {/* Subcategory Pills */}
        {siblingSubcategories.length > 0 && pillParent ? (
          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              href={`/category/${pillParent.slug}`}
              className={`rounded-full border px-3.5 py-1 text-xs font-medium transition ${
                category.id === pillParent.id
                  ? "border-espresso bg-espresso text-ivory"
                  : "border-border bg-card text-espresso hover:border-espresso/50"
              }`}
            >
              All {pillParent.name}
            </Link>
            {siblingSubcategories.map((sub) => (
              <Link
                key={sub.id}
                href={`/category/${sub.slug}`}
                className={`rounded-full border px-3.5 py-1 text-xs font-medium transition ${
                  category.id === sub.id
                    ? "border-espresso bg-espresso text-ivory"
                    : "border-border bg-card text-espresso hover:border-espresso/50"
                }`}
              >
                {sub.name}
              </Link>
            ))}
          </div>
        ) : null}
      </header>

      <ProductGrid
        products={result.items}
        emptyTitle={`No items in ${category.name} yet`}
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

export default function CategoryPage(props: CategoryPageProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Suspense fallback={<ProductGridSkeleton count={8} />}>
        <CategoryContent {...props} />
      </Suspense>
    </div>
  );
}
