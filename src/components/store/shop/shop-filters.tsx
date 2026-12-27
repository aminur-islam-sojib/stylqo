"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface FilterOption {
  name: string;
  slug: string;
}

interface ColorOption {
  name: string;
  hex: string | null;
}

interface ShopFiltersProps {
  categories: FilterOption[];
  collections: FilterOption[];
  sizes: string[];
  colors: ColorOption[];
}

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
  const [searchInput, setSearchInput] = useState(searchParams.get("q") ?? "");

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
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  function clearAll() {
    setSearchInput("");
    router.push(pathname);
    setMobileOpen(false);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    updateParam("q", searchInput.trim() || null);
    setMobileOpen(false);
  }

  const filterBody = (
    <div className="space-y-6">
      {/* Search */}
      <form onSubmit={handleSearchSubmit} className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe" />
        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search clothes..."
          className="h-9 w-full rounded-md border border-border bg-card pl-9 pr-3 text-sm text-espresso outline-none focus:border-espresso"
        />
      </form>

      {/* Categories */}
      {categories.length > 0 ? (
        <div>
          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-espresso">
            Category
          </h3>
          <div className="flex flex-col gap-1">
            {categories.map((cat) => {
              const selected = activeCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => {
                    updateParam("category", selected ? null : cat.slug);
                    setMobileOpen(false);
                  }}
                  className={cn(
                    "rounded-md px-2.5 py-1.5 text-left text-sm transition",
                    selected
                      ? "bg-espresso font-medium text-ivory"
                      : "text-espresso/80 hover:bg-secondary",
                  )}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Collections */}
      {collections.length > 0 ? (
        <div>
          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-espresso">
            Collection
          </h3>
          <div className="flex flex-col gap-1">
            {collections.map((col) => {
              const selected = activeCollection === col.slug;
              return (
                <button
                  key={col.slug}
                  type="button"
                  onClick={() => {
                    updateParam("collection", selected ? null : col.slug);
                    setMobileOpen(false);
                  }}
                  className={cn(
                    "rounded-md px-2.5 py-1.5 text-left text-sm transition",
                    selected
                      ? "bg-espresso font-medium text-ivory"
                      : "text-espresso/80 hover:bg-secondary",
                  )}
                >
                  {col.name}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Sizes */}
      {sizes.length > 0 ? (
        <div>
          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-espresso">
            Size
          </h3>
          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => {
              const selected = activeSize.toLowerCase() === size.toLowerCase();
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => {
                    updateParam("size", selected ? null : size);
                    setMobileOpen(false);
                  }}
                  className={cn(
                    "rounded-md border px-3 py-1 text-xs font-medium transition",
                    selected
                      ? "border-espresso bg-espresso text-ivory"
                      : "border-border bg-card text-espresso hover:border-espresso/50",
                  )}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Colors */}
      {colors.length > 0 ? (
        <div>
          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-espresso">
            Color
          </h3>
          <div className="flex flex-wrap gap-2">
            {colors.map((color) => {
              const selected =
                activeColor.toLowerCase() === color.name.toLowerCase();
              return (
                <button
                  key={color.name}
                  type="button"
                  onClick={() => {
                    updateParam("color", selected ? null : color.name);
                    setMobileOpen(false);
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition",
                    selected
                      ? "border-espresso bg-espresso text-ivory"
                      : "border-border bg-card text-espresso hover:border-espresso/50",
                  )}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-black/15"
                    style={{ backgroundColor: color.hex ?? "#E6DEC8" }}
                  />
                  {color.name}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {activeCount > 0 ? (
        <button
          type="button"
          onClick={clearAll}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-medium text-taupe transition hover:border-espresso hover:text-espresso"
        >
          <X className="h-3.5 w-3.5" />
          Clear all filters ({activeCount})
        </button>
      ) : null}
    </div>
  );

  return (
    <>
      {/* Mobile Trigger */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="inline-flex h-9 items-center gap-2 rounded-md border border-border bg-card px-3 text-sm font-medium text-espresso lg:hidden"
      >
        <SlidersHorizontal className="h-4 w-4" />
        Filters
        {activeCount > 0 ? (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-espresso px-1 text-[11px] text-ivory">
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
    </>
  );
}
