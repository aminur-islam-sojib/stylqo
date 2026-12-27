import { Suspense } from "react";
import type { Metadata } from "next";
import { prisma } from "@/server/db/prisma";
import { requireUser } from "@/server/auth/guards";
import { ProductGrid } from "@/components/store/Home/product-grid";
import { ProductGridSkeleton } from "@/components/store/Home/product-grid-skeleton";
import type { ProductCardDTO } from "@/types/catalog";

export const metadata: Metadata = {
  title: "Wishlist",
};

async function WishlistContent() {
  const user = await requireUser();

  const items = await prisma.wishlistItem.findMany({
    where: {
      userId: user.id,
      product: { status: "ACTIVE" },
    },
    orderBy: { createdAt: "desc" },
    include: {
      product: {
        include: {
          category: { select: { name: true } },
          images: {
            orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
            take: 2,
            select: { objectKey: true, isPrimary: true, sortOrder: true },
          },
          variants: {
            where: { isActive: true },
            select: { size: true, color: true, colorHex: true, stockQty: true },
          },
        },
      },
    },
  });

  const products: ProductCardDTO[] = items.map(({ product }) => {
    const swatchMap = new Map<string, string | null>();
    const sizeSet = new Set<string>();
    let totalStock = 0;

    for (const v of product.variants) {
      if (!swatchMap.has(v.color)) swatchMap.set(v.color, v.colorHex);
      sizeSet.add(v.size);
      totalStock += v.stockQty;
    }

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      basePrice: product.basePrice,
      compareAtPrice: product.compareAtPrice,
      primaryImageKey: product.images[0]?.objectKey ?? null,
      secondaryImageKey: product.images[1]?.objectKey ?? null,
      swatches: Array.from(swatchMap.entries()).map(([color, colorHex]) => ({
        color,
        colorHex,
      })),
      sizes: Array.from(sizeSet),
      totalStock,
      categoryName: product.category?.name ?? null,
    };
  });

  return (
    <ProductGrid
      products={products}
      emptyTitle="Your wishlist is empty"
      emptyDescription="Save pieces you love while browsing and come back anytime."
      clearHref="/shop"
    />
  );
}

export default function WishlistPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 border-b border-border pb-6">
        <h1 className="font-serif text-4xl font-semibold text-espresso">
          Wishlist
        </h1>
        <p className="mt-2 text-sm text-taupe">
          Pieces you&apos;ve saved for later.
        </p>
      </header>

      <Suspense fallback={<ProductGridSkeleton count={4} />}>
        <WishlistContent />
      </Suspense>
    </div>
  );
}
