import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  getProductBySlug,
  getRelatedProducts,
} from "@/server/services/product.service";
import { prisma } from "@/server/db/prisma";
import { getCurrentUser } from "@/server/auth/guards";
import { getMediaUrl } from "@/lib/format";
import { ProductGrid } from "@/components/store/Home/product-grid";
import { ProductGridSkeleton } from "@/components/store/Home/product-grid-skeleton";
import { SectionHeader } from "@/components/store/Home/section-header";
import { ProductDetailClient } from "@/components/store/Product Detail/product-detail-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product Not Found" };

  const primaryImage = product.images[0]?.objectKey;
  const imageUrl = primaryImage
    ? new URL(
        getMediaUrl(primaryImage),
        process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
      ).toString()
    : undefined;

  return {
    title: product.seoTitle ?? product.name,
    description:
      product.seoDescription ??
      product.shortDesc ??
      `Buy ${product.name} at STYLQO. Cash on Delivery nationwide in Bangladesh.`,
    openGraph: {
      title: product.name,
      description: product.shortDesc ?? undefined,
      images: imageUrl ? [{ url: imageUrl }] : undefined,
    },
  };
}

async function ProductContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [related, user] = await Promise.all([
    getRelatedProducts({
      productId: product.id,
      categoryId: product.category?.id ?? null,
      limit: 4,
    }),
    getCurrentUser(),
  ]);
  const isWishlisted = user
    ? Boolean(
        await prisma.wishlistItem.findUnique({
          where: {
            userId_productId: { userId: user.id, productId: product.id },
          },
          select: { id: true },
        }),
      )
    : false;

  return (
    <div className="space-y-16">
      <div>
        {/* Breadcrumb */}
        <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-taupe">
          <Link href="/" className="hover:text-espresso">
            Home
          </Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-espresso">
            Shop
          </Link>
          {product.category ? (
            <>
              <span>/</span>
              <Link
                href={`/category/${product.category.slug}`}
                className="hover:text-espresso"
              >
                {product.category.name}
              </Link>
            </>
          ) : null}
          <span>/</span>
          <span className="truncate text-espresso">{product.name}</span>
        </nav>

        <ProductDetailClient product={product} isWishlisted={isWishlisted} />
      </div>

      {related.length > 0 ? (
        <section className="border-t border-border pt-12">
          <SectionHeader
            title="You May Also Like"
            href={
              product.category ? `/category/${product.category.slug}` : "/shop"
            }
          />
          <ProductGrid products={related} />
        </section>
      ) : null}
    </div>
  );
}

export default function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Suspense fallback={<ProductGridSkeleton count={4} />}>
        <ProductContent params={params} />
      </Suspense>
    </div>
  );
}
