import Link from "next/link";
import type { ProductCardDTO } from "@/types/catalog";
import { ProductCard } from "./product-card";
import { StaggerGrid, StaggerItem } from "@/components/store/motion/store-motion";

interface ProductGridProps {
  products: ProductCardDTO[];
  emptyTitle?: string;
  emptyDescription?: string;
  clearHref?: string;
}

export function ProductGrid({
  products,
  emptyTitle = "No products found",
  emptyDescription = "Try adjusting your filters or browse our full collection.",
  clearHref,
}: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
        <p className="font-serif text-2xl font-medium text-espresso">
          {emptyTitle}
        </p>
        <p className="mt-2 max-w-sm text-sm text-taupe">{emptyDescription}</p>
        {clearHref ? (
          <Link
            href={clearHref}
            className="mt-5 inline-flex items-center rounded-md bg-espresso px-4 py-2 text-sm font-medium text-ivory transition hover:bg-espresso-soft"
          >
            Clear Filters
          </Link>
        ) : null}
      </div>
    );
  }

  return (
    <StaggerGrid className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <StaggerItem key={product.id}>
          <ProductCard product={product} />
        </StaggerItem>
      ))}
    </StaggerGrid>
  );
}
