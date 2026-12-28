"use client";

import { useMemo, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Shirt,
  ShoppingBag,
  Truck,
  ZoomIn,
} from "lucide-react";
import type { ProductDetailDTO } from "@/types/catalog";
import { getMediaUrl } from "@/lib/format";
import { PriceDisplay } from "@/components/shared/price-display";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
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
  const [isHoveringImage, setIsHoveringImage] = useState(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [zoomPreviewSide, setZoomPreviewSide] = useState<
    "right" | "left" | "inside"
  >("right");
  const imageFrameRef = useRef<HTMLDivElement>(null);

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
    setIsHoveringImage(false);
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

  function updateZoomPosition(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const frame = imageFrameRef.current;
    if (!frame || !bounds.width || !bounds.height) return;

    const lensSize = bounds.width * 0.38;
    const lensLeft = Math.min(
      bounds.width - lensSize,
      Math.max(0, event.clientX - bounds.left - lensSize / 2),
    );
    const lensTop = Math.min(
      bounds.height - lensSize,
      Math.max(0, event.clientY - bounds.top - lensSize / 2),
    );

    frame.style.setProperty(
      "--lens-left",
      `${(lensLeft / bounds.width) * 100}%`,
    );
    frame.style.setProperty(
      "--lens-top",
      `${(lensTop / bounds.height) * 100}%`,
    );
    frame.style.setProperty(
      "--zoom-x",
      `${((lensLeft + lensSize / 2) / bounds.width) * 100}%`,
    );
    frame.style.setProperty(
      "--zoom-y",
      `${((lensTop + lensSize / 2) / bounds.height) * 100}%`,
    );

    const previewWidth = Math.min(window.innerWidth * 0.38, 416);
    const margin = 16;
    const gap = 16;
    const fitsRight =
      bounds.right + gap + previewWidth <= window.innerWidth - margin;
    const fitsLeft = bounds.left - gap - previewWidth >= margin;
    const side = fitsRight ? "right" : fitsLeft ? "left" : "inside";
    if (side !== zoomPreviewSide) setZoomPreviewSide(side);

    const previewHeight = Math.min(
      previewWidth * (4 / 3),
      Math.max(1, window.innerHeight - margin * 2),
    );
    const minCenter = margin + previewHeight / 2;
    const maxCenter = window.innerHeight - margin - previewHeight / 2;
    const centerY =
      maxCenter >= minCenter
        ? Math.min(
            maxCenter,
            Math.max(minCenter, bounds.top + bounds.height / 2),
          )
        : window.innerHeight / 2;
    frame.style.setProperty("--preview-center-y", `${centerY - bounds.top}px`);
  }

  function handlePointerEnter(event: PointerEvent<HTMLDivElement>) {
    if (!activeImage || event.pointerType === "touch") return;
    updateZoomPosition(event);
    setIsHoveringImage(true);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (activeImage && event.pointerType !== "touch") updateZoomPosition(event);
  }

  function handlePointerLeave(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "touch") setIsHoveringImage(false);
  }

  function openGallery() {
    setIsHoveringImage(false);
    setIsGalleryOpen(true);
  }

  function moveGallery(direction: -1 | 1) {
    if (visibleImages.length < 2) return;
    setActiveImageIndex(
      (current) =>
        (current + direction + visibleImages.length) % visibleImages.length,
    );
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
                onClick={() => {
                  setActiveImageIndex(idx);
                  setIsHoveringImage(false);
                }}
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
          ref={imageFrameRef}
          className={cn(
            "relative order-1 aspect-3/4 w-full lg:order-2",
            isHoveringImage && "lg:z-30",
            visibleImages.length > 1 ? "lg:col-start-2" : "lg:col-span-2",
          )}
        >
          <div
            className={cn(
              "group relative h-full w-full overflow-hidden rounded-xl border border-border bg-secondary/60",
              activeImage ? "cursor-zoom-in" : "cursor-default",
            )}
            onPointerEnter={handlePointerEnter}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
          >
            {activeImage ? (
              <>
                <Image
                  key={activeImage.id}
                  src={getMediaUrl(activeImage.objectKey)}
                  alt={activeImage.altText ?? product.name}
                  fill
                  preload
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300"
                />
                <button
                  type="button"
                  onClick={openGallery}
                  aria-label={`Open image gallery for ${product.name}`}
                  aria-haspopup="dialog"
                  className="absolute inset-0 z-20 cursor-zoom-in bg-transparent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-espresso"
                >
                  <span className="absolute top-3 right-3 inline-flex h-10 w-10 items-center justify-center rounded-full border border-border/70 bg-white/90 text-espresso shadow-sm backdrop-blur transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 motion-reduce:transition-none lg:opacity-0">
                    <ZoomIn className="h-4 w-4" />
                  </span>
                  <span className="sr-only">Open product image gallery</span>
                </button>
                {isHoveringImage ? (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute z-10 aspect-square w-[38%] border border-white/90 bg-white/20 shadow-[0_0_0_1px_rgba(24,22,20,0.2)]"
                    style={{
                      left: "var(--lens-left, 31%)",
                      top: "var(--lens-top, 31%)",
                    }}
                  />
                ) : null}
              </>
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-taupe/70">
                <Shirt className="h-14 w-14 stroke-[1.25]" />
                <span className="font-serif text-xl tracking-[0.2em]">
                  STYLQO
                </span>
              </div>
            )}
          </div>

          {isHoveringImage && activeImage ? (
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute top-[var(--preview-center-y,50%)] z-40 hidden aspect-3/4 max-h-[calc(100dvh-2rem)] w-[min(38vw,26rem)] -translate-y-1/2 overflow-hidden rounded-xl border border-border bg-white shadow-2xl motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:duration-200 lg:block",
                zoomPreviewSide === "right"
                  ? "left-[calc(100%+1rem)]"
                  : zoomPreviewSide === "left"
                    ? "right-[calc(100%+1rem)]"
                    : "left-1/2 -translate-x-1/2",
              )}
            >
              <Image
                src={getMediaUrl(activeImage.objectKey)}
                alt=""
                fill
                sizes="(max-width: 1280px) 38vw, 416px"
                style={{
                  transform: "scale(2.2)",
                  transformOrigin: "var(--zoom-x, 50%) var(--zoom-y, 50%)",
                }}
                className="object-cover"
              />
            </div>
          ) : null}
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

      <Dialog
        open={isGalleryOpen}
        onOpenChange={(open) => {
          setIsGalleryOpen(open);
          if (!open) setIsHoveringImage(false);
        }}
      >
        <DialogContent className="h-[min(88dvh,56rem)] w-[min(96vw,80rem)] max-w-none overflow-hidden bg-white p-3 motion-reduce:animate-none motion-reduce:transition-none sm:max-w-none sm:p-5">
          <DialogTitle className="sr-only">
            {product.name} image gallery
          </DialogTitle>
          <div className="grid h-full min-h-0 grid-cols-1 grid-rows-[minmax(0,1fr)_auto_auto] gap-3 lg:grid-cols-[5rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)_auto] lg:gap-4">
            {visibleImages.length > 1 ? (
              <div className="order-2 flex min-h-0 min-w-0 gap-2 overflow-x-auto pb-1 lg:order-1 lg:row-span-2 lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto lg:pb-0">
                {isGalleryOpen
                  ? visibleImages.map((img, idx) => (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setActiveImageIndex(idx)}
                        aria-label={`View image ${idx + 1} of ${visibleImages.length}`}
                        aria-pressed={idx === activeImageIndex}
                        className={cn(
                          "relative aspect-3/4 w-14 shrink-0 overflow-hidden rounded-md border bg-secondary/60 transition duration-200 motion-reduce:transition-none lg:w-full",
                          idx === activeImageIndex
                            ? "border-espresso ring-1 ring-espresso"
                            : "border-border opacity-75 hover:opacity-100",
                        )}
                      >
                        <Image
                          src={getMediaUrl(img.objectKey)}
                          alt={
                            img.altText ??
                            `${product.name} thumbnail ${idx + 1}`
                          }
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </button>
                    ))
                  : null}
              </div>
            ) : null}

            <div
              className={cn(
                "relative order-1 min-h-0 overflow-hidden rounded-lg bg-surface lg:order-2 lg:row-start-1",
                visibleImages.length > 1 ? "lg:col-start-2" : "lg:col-span-2",
              )}
            >
              {isGalleryOpen && activeImage ? (
                <Image
                  key={activeImage.id}
                  src={getMediaUrl(activeImage.objectKey)}
                  alt={activeImage.altText ?? product.name}
                  fill
                  loading="eager"
                  sizes="(max-width: 768px) 90vw, 70vw"
                  className="object-contain"
                />
              ) : null}
            </div>

            <div className="order-3 flex items-center justify-between border-t border-border pt-3 lg:col-start-2 lg:row-start-2">
              <span className="text-xs text-taupe">
                Image {activeImageIndex + 1} of {visibleImages.length}
              </span>
              <nav
                aria-label="Product image navigation"
                className="flex items-center gap-3"
              >
                <button
                  type="button"
                  onClick={() => moveGallery(-1)}
                  disabled={visibleImages.length < 2}
                  aria-label="Previous image"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-espresso transition hover:border-espresso disabled:opacity-40 motion-reduce:transition-none"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span
                  aria-live="polite"
                  className="min-w-10 text-center text-xs tabular-nums text-espresso"
                >
                  {activeImageIndex + 1} / {visibleImages.length}
                </span>
                <button
                  type="button"
                  onClick={() => moveGallery(1)}
                  disabled={visibleImages.length < 2}
                  aria-label="Next image"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-espresso transition hover:border-espresso disabled:opacity-40 motion-reduce:transition-none"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </nav>
              <span className="hidden text-xs text-taupe sm:inline">
                Use thumbnails to view another angle
              </span>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
