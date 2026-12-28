"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  LoaderCircle,
  Shirt,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface FilterOptionWithCount {
  name: string;
  slug: string;
  count: number;
}

interface ColorOption {
  name: string;
  hex: string | null;
}

interface ShopFiltersProps {
  categories: FilterOptionWithCount[];
  collections: FilterOptionWithCount[];
  sizes: string[];
  colors: ColorOption[];
}

const GENERAL_SIZE_GUIDE = [
  { size: "S", chest: '38"', length: '27"', shoulder: '17"' },
  { size: "M", chest: '40"', length: '28"', shoulder: '18"' },
  { size: "L", chest: '42"', length: '29"', shoulder: '19"' },
  { size: "XL", chest: '44"', length: '30"', shoulder: '20"' },
  { size: "XXL", chest: '46"', length: '31"', shoulder: '21"' },
];

export function ShopFilters({
  categories,
  collections,
  sizes,
  colors,
}: ShopFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const activeCategory = searchParams.get("category") ?? "";
  const activeCollection = searchParams.get("collection") ?? "";
  const activeSize = searchParams.get("size") ?? "";
  const activeColor = searchParams.get("color") ?? "";
  const activeQuery = searchParams.get("q") ?? "";

  const activeCount = [
    activeCategory,
    activeCollection,
    activeSize,
    activeColor,
    activeQuery,
  ].filter(Boolean).length;

  function updateParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (!value) {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    params.delete("page");
    const qs = params.toString();
    startTransition(() => {
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  function clearAll() {
    startTransition(() => {
      router.push(pathname, { scroll: false });
    });
    setMobileOpen(false);
  }

  const filterBody = (
    <div
      aria-busy={isPending}
      className={cn(
        "space-y-7 transition-opacity duration-200 motion-reduce:transition-none",
        isPending && "opacity-60",
      )}
    >
      {/* CATEGORY */}
      {categories.length > 0 ? (
        <div>
          <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-espresso">
            Category
          </h3>
          <div className="space-y-2">
            {categories.map((cat) => {
              const selected = activeCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  disabled={isPending}
                  onClick={() => {
                    updateParam("category", selected ? null : cat.slug);
                    setMobileOpen(false);
                  }}
                  className="flex w-full items-center justify-between gap-2 text-left text-sm transition hover:text-espresso"
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition",
                        selected
                          ? "border-espresso bg-espresso"
                          : "border-espresso/25 bg-white",
                      )}
                    >
                      {selected ? (
                        <span className="h-1.5 w-1.5 rounded-full bg-white" />
                      ) : null}
                    </span>
                    <span
                      className={cn(
                        selected
                          ? "font-medium text-espresso"
                          : "text-espresso/80",
                      )}
                    >
                      {cat.name}
                    </span>
                  </span>
                  <span className="text-xs tabular-nums text-taupe">
                    ({cat.count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* COLLECTION */}
      {collections.length > 0 ? (
        <div>
          <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-espresso">
            Collection
          </h3>
          <div className="space-y-2">
            {collections.map((col) => {
              const selected = activeCollection === col.slug;
              return (
                <button
                  key={col.slug}
                  type="button"
                  disabled={isPending}
                  onClick={() => {
                    updateParam("collection", selected ? null : col.slug);
                    setMobileOpen(false);
                  }}
                  className="flex w-full items-center justify-between gap-2 text-left text-sm transition hover:text-espresso"
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition",
                        selected
                          ? "border-espresso bg-espresso"
                          : "border-espresso/25 bg-white",
                      )}
                    >
                      {selected ? (
                        <span className="h-1.5 w-1.5 rounded-full bg-white" />
                      ) : null}
                    </span>
                    <span
                      className={cn(
                        selected
                          ? "font-medium text-espresso"
                          : "text-espresso/80",
                      )}
                    >
                      {col.name}
                    </span>
                  </span>
                  <span className="text-xs tabular-nums text-taupe">
                    ({col.count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* SIZE */}
      {sizes.length > 0 ? (
        <div>
          <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-espresso">
            Size
          </h3>
          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => {
              const selected = activeSize.toLowerCase() === size.toLowerCase();
              return (
                <button
                  key={size}
                  type="button"
                  disabled={isPending}
                  onClick={() => {
                    updateParam("size", selected ? null : size);
                    setMobileOpen(false);
                  }}
                  className={cn(
                    "min-w-10 rounded-md border px-2.5 py-1.5 text-xs font-medium transition",
                    selected
                      ? "border-espresso bg-espresso text-white"
                      : "border-border bg-white text-espresso hover:border-espresso/50",
                  )}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* COLOR */}
      {colors.length > 0 ? (
        <div>
          <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-espresso">
            Color
          </h3>
          <div className="flex flex-wrap gap-x-4 gap-y-2.5">
            {colors.map((color) => {
              const selected =
                activeColor.toLowerCase() === color.name.toLowerCase();
              return (
                <button
                  key={color.name}
                  type="button"
                  disabled={isPending}
                  onClick={() => {
                    updateParam("color", selected ? null : color.name);
                    setMobileOpen(false);
                  }}
                  className="inline-flex items-center gap-2 text-xs transition"
                >
                  <span
                    className={cn(
                      "h-3.5 w-3.5 rounded-full border",
                      selected
                        ? "border-espresso ring-2 ring-espresso/25"
                        : "border-black/15",
                    )}
                    style={{ backgroundColor: color.hex ?? "#E8E6E3" }}
                  />
                  <span
                    className={cn(
                      selected
                        ? "font-semibold text-espresso"
                        : "text-espresso/80 hover:text-espresso",
                    )}
                  >
                    {color.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Clear Filters */}
      {activeCount > 0 ? (
        <button
          type="button"
          disabled={isPending}
          onClick={clearAll}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-white px-3 py-2 text-xs font-medium text-taupe transition hover:border-espresso hover:text-espresso"
        >
          <X className="h-3.5 w-3.5" />
          Clear all ({activeCount})
        </button>
      ) : null}

      {/* Need Help? / Size Guide Card */}
      <div className="rounded-xl bg-surface p-5 text-center">
        <Shirt className="mx-auto h-6 w-6 stroke-[1.4] text-espresso/80" />
        <p className="mt-2.5 text-sm font-semibold text-espresso">Need Help?</p>
        <p className="mt-0.5 text-xs text-taupe">Find the perfect size.</p>
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-espresso underline underline-offset-4 transition hover:text-espresso-soft"
        >
          Size Guide
          <ArrowRight className="h-3 w-3" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Trigger */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-busy={isPending}
        className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-white px-3 text-sm font-medium text-espresso transition-opacity duration-200 motion-reduce:transition-none lg:hidden"
      >
        {isPending ? (
          <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" />
        ) : (
          <SlidersHorizontal className="h-4 w-4" />
        )}
        Filters
        {activeCount > 0 ? (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-espresso px-1 text-[11px] text-white">
            {activeCount}
          </span>
        ) : null}
      </button>

      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 lg:block">{filterBody}</aside>

      {/* Mobile Drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="w-80 overflow-y-auto bg-background"
        >
          <SheetHeader className="border-b border-border pb-4 text-left">
            <SheetTitle className="font-serif text-2xl text-espresso">
              Filters
            </SheetTitle>
          </SheetHeader>
          <div className="mt-6">{filterBody}</div>
        </SheetContent>
      </Sheet>

      {/* General Size Guide Dialog */}
      <Dialog open={guideOpen} onOpenChange={setGuideOpen}>
        <DialogContent className="bg-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl text-espresso">
              Size Guide
            </DialogTitle>
            <p className="text-xs text-taupe">
              Standard garment measurements in inches. Individual items may also
              include a specific chart on their product page.
            </p>
          </DialogHeader>
          <div className="mt-2 overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface text-xs uppercase tracking-wider text-espresso">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Size</th>
                  <th className="px-4 py-2.5 font-semibold">Chest</th>
                  <th className="px-4 py-2.5 font-semibold">Length</th>
                  <th className="px-4 py-2.5 font-semibold">Shoulder</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {GENERAL_SIZE_GUIDE.map((row) => (
                  <tr key={row.size}>
                    <td className="px-4 py-2.5 font-medium text-espresso">
                      {row.size}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums text-taupe">
                      {row.chest}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums text-taupe">
                      {row.length}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums text-taupe">
                      {row.shoulder}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
