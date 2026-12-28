"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ProductSortOption } from "@/types/catalog";
import { cn } from "@/lib/utils";

export function ShopSortSelect({ current }: { current: ProductSortOption }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  function handleChange(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "newest") {
      params.delete("sort");
    } else {
      params.set("sort", value);
    }
    params.delete("page");
    const query = params.toString();
    startTransition(() => {
      router.push(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    });
  }

  return (
    <select
      aria-label="Sort products"
      value={current}
      disabled={isPending}
      aria-busy={isPending}
      onChange={(e) => handleChange(e.target.value)}
      className={cn(
        "h-9 rounded-md border border-border bg-card px-3 text-sm text-espresso outline-none transition-opacity duration-200 focus:border-espresso motion-reduce:transition-none",
        isPending && "opacity-60",
      )}
    >
      <option value="newest">Newest</option>
      <option value="price_asc">Price: Low to High</option>
      <option value="price_desc">Price: High to Low</option>
    </select>
  );
}
