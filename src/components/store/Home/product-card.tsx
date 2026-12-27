import Link from "next/link";
import Image from "next/image";
import { Shirt } from "lucide-react";
import type { ProductCardDTO } from "@/types/catalog";
import { formatBDT, getMediaUrl } from "@/lib/format";
import { CardWishlistButton } from "../Wishlist/card-wishlist-button";

interface ProductCardProps {
  product: ProductCardDTO;
}

export function ProductCard({ product }: ProductCardProps) {
  const isOutOfStock = product.totalStock <= 0;
  const hasPrimary = Boolean(product.primaryImageKey);
  const hasSecondary = Boolean(product.secondaryImageKey);

  const hasDiscount =
    typeof product.compareAtPrice === "number" &&
    product.compareAtPrice > product.basePrice;
  const discountPct = hasDiscount
    ? Math.round(
        ((product.compareAtPrice! - product.basePrice) /
          product.compareAtPrice!) *
          100,
      )
    : 0;

  return (
    <Link href={`/product/${product.slug}`} className="group flex flex-col">
      {/* Light Gray Rounded Image Box */}
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-surface">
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
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-taupe/50 transition-transform duration-500 group-hover:scale-105">
            <Shirt className="h-10 w-10 stroke-[1.2]" />
            <span className="font-serif text-xs tracking-[0.2em] uppercase">
              STYLQO
            </span>
          </div>
        )}

        {/* Top-left Pill Badge */}
        {isOutOfStock ? (
          <span className="absolute left-3 top-3 rounded-full bg-espresso px-2.5 py-0.5 text-[11px] font-medium text-white">
            Sold Out
          </span>
        ) : hasDiscount ? (
          <span className="absolute left-3 top-3 rounded-full bg-espresso px-2.5 py-0.5 text-[11px] font-semibold text-white">
            -{discountPct}%
          </span>
        ) : null}

        {/* Top-right Floating Heart */}
        <div className="absolute right-3 top-3">
          <CardWishlistButton productId={product.id} />
        </div>
      </div>

      {/* Details: Swatches → Title → Price */}
      <div className="mt-3 flex flex-col gap-1.5">
        {product.swatches.length > 0 ? (
          <div className="flex items-center gap-1.5">
            {product.swatches.slice(0, 4).map((swatch) => (
              <span
                key={swatch.color}
                title={swatch.color}
                className="h-3 w-3 rounded-full border border-espresso/20"
                style={{ backgroundColor: swatch.colorHex ?? "#E8E6E3" }}
              />
            ))}
            {product.swatches.length > 4 ? (
              <span className="text-[10px] text-taupe">
                +{product.swatches.length - 4}
              </span>
            ) : null}
          </div>
        ) : null}

        <h3 className="line-clamp-1 text-sm font-medium text-espresso transition-colors group-hover:text-espresso-soft">
          {product.name}
        </h3>

        <div className="flex items-baseline gap-2">
          <span className="text-sm font-semibold tabular-nums text-espresso">
            {formatBDT(product.basePrice)}
          </span>
          {hasDiscount ? (
            <span className="text-xs tabular-nums text-taupe line-through">
              {formatBDT(product.compareAtPrice!)}
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
