import Link from "next/link";
import Image from "next/image";
import { Shirt } from "lucide-react";
import type { ProductCardDTO } from "@/types/catalog";
import { getMediaUrl } from "@/lib/format";
import { PriceDisplay } from "@/components/shared/price-display";

interface ProductCardProps {
  product: ProductCardDTO;
}

export function ProductCard({ product }: ProductCardProps) {
  const isOutOfStock = product.totalStock <= 0;
  const hasPrimary = Boolean(product.primaryImageKey);
  const hasSecondary = Boolean(product.secondaryImageKey);

  return (
    <Link href={`/product/${product.slug}`} className="group flex flex-col">
      {/* Editorial 3:4 Portrait Image */}
      <div className="relative aspect-3/4 w-full overflow-hidden rounded-lg border border-border bg-secondary/60">
        {hasPrimary ? (
          <>
            <Image
              src={getMediaUrl(product.primaryImageKey)}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className={`object-cover transition-all duration-500 ${
                hasSecondary ? "group-hover:opacity-0" : "group-hover:scale-105"
              }`}
            />
            {hasSecondary ? (
              <Image
                src={getMediaUrl(product.secondaryImageKey)}
                alt={`${product.name} alternate view`}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover opacity-0 transition-all duration-500 group-hover:scale-105 group-hover:opacity-100"
              />
            ) : null}
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-taupe/70 transition-colors group-hover:bg-secondary">
            <Shirt className="h-8 w-8 stroke-[1.25]" />
            <span className="font-serif text-sm tracking-[0.15em] uppercase">
              STYLQO
            </span>
          </div>
        )}

        {/* Top-left Status Badge */}
        {isOutOfStock ? (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-espresso/90 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-ivory">
            Out of Stock
          </span>
        ) : null}
      </div>

      {/* Product Info */}
      <div className="mt-3 flex flex-1 flex-col gap-1.5">
        {product.categoryName ? (
          <p className="text-[11px] uppercase tracking-wider text-taupe">
            {product.categoryName}
          </p>
        ) : null}

        <h3 className="line-clamp-2 text-sm font-medium leading-snug text-espresso transition-colors group-hover:text-espresso-soft">
          {product.name}
        </h3>

        <PriceDisplay
          price={product.basePrice}
          compareAtPrice={product.compareAtPrice}
          size="sm"
        />

        {/* Color Swatches */}
        {product.swatches.length > 0 ? (
          <div className="mt-1 flex items-center gap-1.5">
            {product.swatches.slice(0, 5).map((swatch) => (
              <span
                key={swatch.color}
                title={swatch.color}
                className="h-3.5 w-3.5 rounded-full border border-espresso/20"
                style={{
                  backgroundColor: swatch.colorHex ?? "#E6DEC8",
                }}
              />
            ))}
            {product.swatches.length > 5 ? (
              <span className="text-[10px] text-taupe">
                +{product.swatches.length - 5}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    </Link>
  );
}
