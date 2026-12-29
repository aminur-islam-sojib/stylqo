"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { slugify } from "@/lib/format";
import { saveProductAction } from "@/server/actions/product.actions";

import type { ProductStatus } from "@/generated/prisma/client";
import { ImageUploader, UploadedImageItem } from "../Image/image-uploader";

interface OptionItem {
  id: string;
  name: string;
}

interface VariantRow {
  id?: string;
  sku: string;
  size: string;
  color: string;
  colorHex: string;
  priceOverride: string;
  stockQty: string;
}

interface ProductFormProps {
  categories: OptionItem[];
  collections: OptionItem[];
  initialData?: {
    id: string;
    name: string;
    slug: string;
    shortDesc: string;
    description: string;
    fabric: string;
    fitType: string;
    careNotes: string;
    basePrice: number;
    compareAtPrice: number | null;
    status: ProductStatus;
    isFeatured: boolean;
    categoryId: string;
    collectionIds: string[];
    variants: VariantRow[];
    images: UploadedImageItem[];
  };
}

export function ProductForm({
  categories,
  collections,
  initialData,
}: ProductFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [name, setName] = useState(initialData?.name ?? "");
  const [slug, setSlug] = useState(initialData?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initialData?.slug));
  const [shortDesc, setShortDesc] = useState(initialData?.shortDesc ?? "");
  const [description, setDescription] = useState(
    initialData?.description ?? "",
  );
  const [fabric, setFabric] = useState(initialData?.fabric ?? "");
  const [fitType, setFitType] = useState(initialData?.fitType ?? "");
  const [careNotes, setCareNotes] = useState(initialData?.careNotes ?? "");
  const [basePrice, setBasePrice] = useState(
    initialData ? String(initialData.basePrice) : "",
  );
  const [compareAtPrice, setCompareAtPrice] = useState(
    initialData?.compareAtPrice ? String(initialData.compareAtPrice) : "",
  );
  const [status, setStatus] = useState<ProductStatus>(
    initialData?.status ?? "ACTIVE",
  );
  const [isFeatured, setIsFeatured] = useState(
    initialData?.isFeatured ?? false,
  );
  const [categoryId, setCategoryId] = useState(initialData?.categoryId ?? "");
  const [collectionIds, setCollectionIds] = useState<string[]>(
    initialData?.collectionIds ?? [],
  );
  const [variants, setVariants] = useState<VariantRow[]>(
    initialData?.variants.length
      ? initialData.variants
      : [
          {
            sku: "",
            size: "M",
            color: "Black",
            colorHex: "#1A1A1A",
            priceOverride: "",
            stockQty: "10",
          },
        ],
  );
  const [images, setImages] = useState<UploadedImageItem[]>(
    initialData?.images ?? [],
  );

  const initialStockById = useMemo(() => {
    const map = new Map<string, number>();
    for (const v of initialData?.variants ?? []) {
      if (v.id) {
        map.set(v.id, Math.max(0, Number(v.stockQty) || 0));
      }
    }
    return map;
  }, [initialData?.variants]);

  const availableColors = useMemo(
    () =>
      Array.from(new Set(variants.map((v) => v.color.trim()).filter(Boolean))),
    [variants],
  );

  function toggleCollection(id: string) {
    setCollectionIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    );
  }

  function updateVariant(idx: number, field: keyof VariantRow, value: string) {
    setVariants((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row)),
    );
  }

  function addVariantRow() {
    setVariants((prev) => [
      ...prev,
      {
        sku: "",
        size: "",
        color: prev[prev.length - 1]?.color ?? "",
        colorHex: prev[prev.length - 1]?.colorHex ?? "#2E160A",
        priceOverride: "",
        stockQty: "0",
      },
    ]);
  }

  function removeVariantRow(idx: number) {
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    startTransition(async () => {
      const res = await saveProductAction({
        id: initialData?.id,
        name,
        slug: slug || slugify(name),
        shortDesc,
        description,
        fabric,
        fitType,
        careNotes,
        basePrice: Number(basePrice) || 0,
        compareAtPrice: compareAtPrice ? Number(compareAtPrice) : null,
        status,
        isFeatured,
        categoryId: categoryId || null,
        collectionIds,
        variants: variants.map((v) => ({
          id: v.id,
          sku: v.sku,
          size: v.size,
          color: v.color,
          colorHex: v.colorHex,
          priceOverride: v.priceOverride ? Number(v.priceOverride) : null,
          stockQty: Math.max(0, Number(v.stockQty) || 0),
          ...(v.id && initialStockById.has(v.id)
            ? { expectedStockQty: initialStockById.get(v.id) }
            : {}),
        })),
        images,
      });

      if (!res.ok) {
        toast.error(res.error ?? "Save failed");
        return;
      }

      toast.success(initialData ? "Product updated" : "Product created");
      router.push("/admin/products");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-8">
          <section className="space-y-4 rounded-xl border border-border bg-card p-6">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-taupe">
              Basic Info
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium text-espresso">
                  Product Name *
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => {
                    const next = e.target.value;
                    setName(next);
                    if (!slugTouched) setSlug(slugify(next));
                  }}
                  placeholder="e.g., Heavyweight Boxy Tee — Espresso"
                  className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium text-espresso">
                  URL Slug *
                </label>
                <input
                  required
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value);
                  }}
                  placeholder="heavyweight-boxy-tee-espresso"
                  className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium text-taupe">
                  Short Description
                </label>
                <input
                  value={shortDesc}
                  onChange={(e) => setShortDesc(e.target.value)}
                  placeholder="One-line summary shown near the price"
                  className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium text-taupe">
                  Full Description
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-taupe">Fabric</label>
                <input
                  value={fabric}
                  onChange={(e) => setFabric(e.target.value)}
                  placeholder="100% Combed Cotton, 220 GSM"
                  className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-taupe">
                  Fit Type
                </label>
                <input
                  value={fitType}
                  onChange={(e) => setFitType(e.target.value)}
                  placeholder="Relaxed Fit"
                  className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium text-taupe">
                  Care Instructions
                </label>
                <input
                  value={careNotes}
                  onChange={(e) => setCareNotes(e.target.value)}
                  placeholder="Machine wash cold inside out."
                  className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
                />
              </div>
            </div>
          </section>

          {/* Images */}
          <section className="space-y-4 rounded-xl border border-border bg-card p-6">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-taupe">
                Product Photos
              </h2>
              <p className="mt-0.5 text-xs text-taupe">
                Tag photos with a color below so clicking a swatch switches the
                gallery automatically.
              </p>
            </div>
            <ImageUploader
              images={images}
              onChange={setImages}
              folder="products"
              availableColors={availableColors}
            />
          </section>

          {/* Variant Matrix */}
          <section className="space-y-4 rounded-xl border border-border bg-card p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-taupe">
                Variants (Size / Color / Stock)
              </h2>
              <button
                type="button"
                onClick={addVariantRow}
                className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs font-medium text-espresso hover:border-espresso"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Variant
              </button>
            </div>

            <div className="space-y-3">
              {variants.map((row, idx) => (
                <div
                  key={row.id ?? `new-${idx}`}
                  className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-background p-3 sm:grid-cols-12 sm:items-end"
                >
                  <div className="col-span-2 space-y-1 sm:col-span-3">
                    <label className="text-[10px] uppercase text-taupe">
                      SKU *
                    </label>
                    <input
                      required
                      value={row.sku}
                      onChange={(e) =>
                        updateVariant(idx, "sku", e.target.value)
                      }
                      placeholder="STQ-TEE-BLK-M"
                      className="h-8 w-full rounded border border-border bg-card px-2 text-xs uppercase text-espresso outline-none focus:border-espresso"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[10px] uppercase text-taupe">
                      Size *
                    </label>
                    <input
                      required
                      value={row.size}
                      onChange={(e) =>
                        updateVariant(idx, "size", e.target.value)
                      }
                      placeholder="M"
                      className="h-8 w-full rounded border border-border bg-card px-2 text-xs text-espresso outline-none focus:border-espresso"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[10px] uppercase text-taupe">
                      Color *
                    </label>
                    <input
                      required
                      value={row.color}
                      onChange={(e) =>
                        updateVariant(idx, "color", e.target.value)
                      }
                      placeholder="Espresso"
                      className="h-8 w-full rounded border border-border bg-card px-2 text-xs text-espresso outline-none focus:border-espresso"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-1">
                    <label className="text-[10px] uppercase text-taupe">
                      Hex
                    </label>
                    <input
                      type="color"
                      value={row.colorHex || "#2E160A"}
                      onChange={(e) =>
                        updateVariant(idx, "colorHex", e.target.value)
                      }
                      className="h-8 w-full cursor-pointer rounded border border-border bg-card p-0.5"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[10px] uppercase text-taupe">
                      Override ৳
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={row.priceOverride}
                      onChange={(e) =>
                        updateVariant(idx, "priceOverride", e.target.value)
                      }
                      placeholder="Base"
                      className="h-8 w-full rounded border border-border bg-card px-2 text-xs text-espresso outline-none focus:border-espresso"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-1">
                    <label className="text-[10px] uppercase text-taupe">
                      Qty *
                    </label>
                    <input
                      required
                      type="number"
                      min={0}
                      value={row.stockQty}
                      onChange={(e) =>
                        updateVariant(idx, "stockQty", e.target.value)
                      }
                      className="h-8 w-full rounded border border-border bg-card px-2 text-xs text-espresso outline-none focus:border-espresso"
                    />
                  </div>
                  <div className="flex justify-end sm:col-span-1">
                    {variants.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => removeVariantRow(idx)}
                        className="flex h-8 w-8 items-center justify-center rounded border border-border text-taupe hover:border-rose-300 hover:text-rose-700"
                        aria-label="Remove variant"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <div className="space-y-6 lg:col-span-4">
          <section className="space-y-4 rounded-xl border border-border bg-card p-6">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-taupe">
              Pricing & Status
            </h2>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-espresso">
                Base Price (BDT) *
              </label>
              <input
                required
                type="number"
                min={1}
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                placeholder="1450"
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-taupe">
                Compare-at Price (Optional)
              </label>
              <input
                type="number"
                min={1}
                value={compareAtPrice}
                onChange={(e) => setCompareAtPrice(e.target.value)}
                placeholder="1800"
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-espresso">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
              >
                <option value="ACTIVE">Active (Visible)</option>
                <option value="DRAFT">Draft (Hidden)</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-espresso">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="accent-espresso"
              />
              Featured product
            </label>
          </section>

          <section className="space-y-4 rounded-xl border border-border bg-card p-6">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-taupe">
              Organization
            </h2>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-espresso">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
              >
                <option value="">Uncategorized</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-espresso">Collections</p>
              <div className="space-y-2">
                {collections.map((col) => (
                  <label
                    key={col.id}
                    className="flex cursor-pointer items-center gap-2 text-sm text-espresso"
                  >
                    <input
                      type="checkbox"
                      checked={collectionIds.includes(col.id)}
                      onChange={() => toggleCollection(col.id)}
                      className="accent-espresso"
                    />
                    {col.name}
                  </label>
                ))}
              </div>
            </div>
          </section>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-espresso text-sm font-medium text-ivory transition hover:bg-espresso-soft disabled:opacity-60"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {initialData ? "Save Changes" : "Create Product"}
          </button>
        </div>
      </div>
    </form>
  );
}
