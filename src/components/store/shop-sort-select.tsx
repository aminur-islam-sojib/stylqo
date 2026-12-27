"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ProductSortOption } from "@/types/catalog";

export function ShopSortSelect({ current }: { current: ProductSortOption }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function handleChange(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "newest") {
      params.delete("sort");
    } else {
      params.set("sort", value);
    }
    params.delete("page");
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  return (
    <select
      aria-label="Sort products"
      value={current}
      onChange={(e) => handleChange(e.target.value)}
      className="h-9 rounded-md border border-border bg-card px-3 text-sm text-espresso outline-none focus:border-espresso"
    >
      <option value="newest">Newest</option>
      <option value="price_asc">Price: Low to High</option>
      <option value="price_desc">Price: High to Low</option>
    </select>
  );
}
