"use client";

import { useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LayoutGrid, List } from "lucide-react";
import { cn } from "@/lib/utils";

export function ShopViewToggle({ current }: { current: "grid" | "list" }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  function setView(view: "grid" | "list") {
    const params = new URLSearchParams(searchParams.toString());
    if (view === "grid") {
      params.delete("view");
    } else {
      params.set("view", "list");
    }
    const qs = params.toString();
    startTransition(() => {
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  return (
    <div
      aria-busy={isPending}
      className={cn(
        "inline-flex items-center gap-1.5 transition-opacity duration-200 motion-reduce:transition-none",
        isPending && "opacity-60",
      )}
    >
      <button
        type="button"
        onClick={() => setView("grid")}
        disabled={isPending}
        aria-label="Grid view"
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-md border transition",
          current === "grid"
            ? "border-espresso bg-espresso text-white"
            : "border-border bg-white text-espresso hover:border-espresso/40",
        )}
      >
        <LayoutGrid className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => setView("list")}
        disabled={isPending}
        aria-label="List view"
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-md border transition",
          current === "list"
            ? "border-espresso bg-espresso text-white"
            : "border-border bg-white text-espresso hover:border-espresso/40",
        )}
      >
        <List className="h-4 w-4" />
      </button>
    </div>
  );
}
