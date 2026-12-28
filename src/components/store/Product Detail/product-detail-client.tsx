"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ChevronDown, Shirt, ShoppingBag, Truck } from "lucide-react";
import type { ProductDetailDTO } from "@/types/catalog";
import { getMediaUrl } from "@/lib/format";
import { PriceDisplay } from "@/components/shared/price-display";
import { cn } from "@/lib/utils";
import { WishlistButton } from "@/components/store/Wishlist/wishlist-button";
import { SizeGuideModal } from "./size-guide-modal";
import { useCartStore } from "@/store/cart.store";

interface ProductDetailClientProps {
  product: ProductDetailDTO;
  isWishlisted: boolean;
}

export function ProductDetailClient({
  product,
  isWishlisted,
}: ProductDetailClientProps) {
  const colors = useMemo(() => {
    const map = new Map<string, string | null>();
    for (const v of product.variants) {
      if (!map.has(v.color)) map.set(v.color, v.colorHex);
    }
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [product.variants]);

  const initialVariant =
    product.variants.find((v) => v.stockQty > 0) ?? product.variants[0] ?? null;

  const [selectedColor, setSelectedColor] = useState<string>(
    initialVariant?.color ?? colors[0]?.name ?? "",
  );
  const [selectedSize, setSelectedSize] = useState<string>(
    initialVariant?.size ?? "",
  );
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Filter images to match selected color when colorTag is present
  const visibleImages = useMemo(() => {
    if (product.images.length === 0) return [];
    const matching = product.images.filter(
      (img) =>
        img.colorTag &&
        img.colorTag.toLowerCase() === selectedColor.toLowerCase(),
    );
    return matching.length > 0 ? matching : product.images;
  }, [product.images, selectedColor]);

  const sizesForColor = useMemo(() => {
    return product.variants.filter(
      (v) => v.color.toLowerCase() === selectedColor.toLowerCase(),
    );
  }, [product.variants, selectedColor]);

  const selectedVariant = useMemo(() => {
    return (
      sizesForColor.find((v) => v.size === selectedSize) ??
      sizesForColor[0] ??
      null
    );
  }, [sizesForColor, selectedSize]);

  const activeImage =
    visibleImages[
      Math.min(activeImageIndex, Math.max(0, visibleImages.length - 1))
    ] ?? null;

  const displayPrice = selectedVariant?.price ?? product.basePrice;
  const inStock = Boolean(selectedVariant && selectedVariant.stockQty > 0);
  const lowStock = Boolean(
    selectedVariant &&
    selectedVariant.stockQty > 0 &&
    selectedVariant.stockQty <= 5,
  );

  function handleColorSelect(colorName: string) {
    setSelectedColor(colorName);
    setActiveImageIndex(0);
    const matchingVariants = product.variants.filter(
      (v) => v.color.toLowerCase() === colorName.toLowerCase(),
    );
    const keepCurrentSize = matchingVariants.find(
      (v) => v.size === selectedSize && v.stockQty > 0,
    );
    const firstAvailable =
      keepCurrentSize ??
      matchingVariants.find((v) => v.stockQty > 0) ??
      matchingVariants[0];
    if (firstAvailable) {
      setSelectedSize(firstAvailable.size);
    }
  }

  const addItem = useCartStore((s) => s.addItem);

  function handleAddToCart() {
    if (!selectedVariant || !inStock) return;
    addItem({
      variantId: selectedVariant.id,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      size: selectedVariant.size,
      color: selectedVariant.color,
      price: displayPrice,
      imageKey: activeImage?.objectKey ?? product.images[0]?.objectKey ?? null,
      maxStock: selectedVariant.stockQty,
    });
  }

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
      {/* Left: Gallery */}
      <div className="grid grid-cols-1 gap-4 lg:col-span-7 lg:grid-cols-[4.5rem_minmax(0,1fr)] lg:gap-4">
        {visibleImages.length > 1 ? (
          <div className="order-2 flex min-w-0 gap-3 overflow-x-auto pb-1 lg:order-1 lg:flex-col lg:overflow-visible lg:pb-0">
            {visibleImages.map((img, idx) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveImageIndex(idx)}
                aria-label={`View image ${idx + 1} of ${visibleImages.length}`}
                aria-pressed={idx === activeImageIndex}
                className={cn(
                  "relative aspect-3/4 w-20 shrink-0 overflow-hidden rounded-md border bg-secondary/60 transition duration-200 ease-out motion-reduce:transition-none lg:w-full",
                  idx === activeImageIndex
                    ? "border-espresso ring-1 ring-espresso"
                    : "border-border opacity-75 hover:opacity-100",
                )}
              >
                <Image
                  src={getMediaUrl(img.objectKey)}
                  alt={img.altText ?? `${product.name} thumbnail ${idx + 1}`}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        ) : null}

        <div
          className={cn(
            "relative order-1 aspect-3/4 w-full overflow-hidden rounded-xl border border-border bg-secondary/60 lg:order-2",
            visibleImages.length > 1 ? "lg:col-start-2" : "lg:col-span-2",
          )}
        >
          {activeImage ? (
            <Image
              key={activeImage.id}
              src={getMediaUrl(activeImage.objectKey)}
              alt={activeImage.altText ?? product.name}
              fill
              preload
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-taupe/70">
              <Shirt className="h-14 w-14 stroke-[1.25]" />
              <span className="font-serif text-xl tracking-[0.2em]">
                STYLQO
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Right: Product Info & Picker */}
      <div className="flex flex-col lg:col-span-5">
        {product.category ? (
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-taupe">
            {product.category.name}
          </p>
        ) : null}

        <h1 className="mt-2 font-serif text-3xl font-semibold leading-tight text-espresso sm:text-4xl">
          {product.name}
        </h1>

        <div className="mt-4">
          <PriceDisplay
            price={displayPrice}
            compareAtPrice={product.compareAtPrice}
            size="lg"
          />
        </div>

        {product.shortDesc ? (
          <p className="mt-4 text-sm leading-relaxed text-taupe">
            {product.shortDesc}
          </p>
        ) : null}

        {/* Color Picker */}
        {colors.length > 0 ? (
          <div className="mt-7">
            <div className="mb-2.5 flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-wider text-espresso">
                Color:{" "}
                <span className="font-normal text-taupe">{selectedColor}</span>
              </span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {colors.map((color) => {
                const selected = color.name === selectedColor;
                return (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() => handleColorSelect(color.name)}
                    aria-label={`Select color ${color.name}`}
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-full border-2 transition",
                      selected
                        ? "border-espresso"
                        : "border-transparent hover:border-espresso/40",
                    )}
                  >
                    <span
                      className="h-6.5 w-6.5 rounded-full border border-black/15"
                      style={{ backgroundColor: color.hex ?? "#E6DEC8" }}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Size Picker */}
        {sizesForColor.length > 0 ? (
          <div className="mt-6">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-espresso">
                Size
              </span>
              {product.sizeChart ? (
                <SizeGuideModal sizeChart={product.sizeChart} />
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              {sizesForColor.map((variant) => {
                const selected = variant.id === selectedVariant?.id;
                const unavailable = variant.stockQty <= 0;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    disabled={unavailable}
                    onClick={() => setSelectedSize(variant.size)}
                    className={cn(
                      "min-w-12 rounded-md border px-3.5 py-2 text-sm font-medium transition",
                      selected && !unavailable
                        ? "border-espresso bg-espresso text-ivory"
                        : "border-border bg-card text-espresso hover:border-espresso",
                      unavailable &&
                        "cursor-not-allowed border-dashed border-border bg-secondary/40 text-taupe/60 line-through",
                    )}
                  >
                    {variant.size}
                  </button>
                );
              })}
            </div>

            {lowStock ? (
              <p className="mt-2.5 text-xs font-medium text-amber-700">
                Only {selectedVariant?.stockQty} left in stock
              </p>
            ) : !inStock ? (
              <p className="mt-2.5 text-xs font-medium text-rose-700">
                Currently out of stock in this size
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Actions */}
        <div className="mt-8 flex gap-3">
          <button
            type="button"
            disabled={!inStock}
            onClick={handleAddToCart}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-md bg-espresso px-6 text-sm font-medium text-ivory transition hover:bg-espresso-soft disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ShoppingBag className="h-4 w-4" />
            {inStock ? "Add to Cart" : "Out of Stock"}
          </button>

          <WishlistButton
            key={product.id}
            productId={product.id}
            initialWishlisted={isWishlisted}
            className="h-12 w-12"
          />
        </div>

        {/* COD Info Box */}
        <div className="mt-5 flex items-start gap-3 rounded-lg border border-border bg-secondary/40 p-3.5 text-xs text-espresso">
          <Truck className="mt-0.5 h-4 w-4 shrink-0 text-espresso" />
          <div className="space-y-0.5">
            <p className="font-semibold">Cash on Delivery Available</p>
            <p className="text-taupe">
              Inside Dhaka: ৳70 (1–2 days) · Outside Dhaka: ৳130 (3–5 days)
            </p>
          </div>
        </div>

        {/* Details Accordions */}
        <div className="mt-8 divide-y divide-border border-y border-border">
          {product.description || product.fabric || product.fitType ? (
            <details open className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-espresso">
                Description & Fabric
                <ChevronDown className="h-4 w-4 text-taupe transition-transform group-open:rotate-180" />
              </summary>
              <div className="mt-3 space-y-2 text-sm leading-relaxed text-taupe">
                {product.description ? <p>{product.description}</p> : null}
                {product.fabric ? (
                  <p>
                    <span className="font-medium text-espresso">Fabric:</span>{" "}
                    {product.fabric}
                  </p>
                ) : null}
                {product.fitType ? (
                  <p>
                    <span className="font-medium text-espresso">Fit:</span>{" "}
                    {product.fitType}
                  </p>
                ) : null}
              </div>
            </details>
          ) : null}

          {product.careNotes ? (
            <details className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-espresso">
                Care Instructions
                <ChevronDown className="h-4 w-4 text-taupe transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-taupe">
                {product.careNotes}
              </p>
            </details>
          ) : null}

          <details className="group py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-espresso">
              Delivery & Easy Exchange
              <ChevronDown className="h-4 w-4 text-taupe transition-transform group-open:rotate-180" />
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-taupe">
              Pay when your parcel arrives. Size exchanges are accepted within 7
              days of delivery as long as the item is unworn with original tags.
            </p>
          </details>
        </div>

        {selectedVariant ? (
          <p className="mt-4 text-[11px] text-taupe">
            SKU: {selectedVariant.sku}
          </p>
        ) : null}
      </div>
    </div>
  );
}
