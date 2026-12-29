"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface StatusTab {
  key: string; // "" for All
  label: string;
  count: number;
}

export function OrdersFilterBar({
  tabs,
  activeStatus,
  initialQuery,
}: {
  tabs: StatusTab[];
  activeStatus: string;
  initialQuery: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [isPending, startTransition] = useTransition();

  function navigate(nextStatus: string, nextQuery: string) {
    const params = new URLSearchParams();
    if (nextStatus) params.set("status", nextStatus);
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    const qs = params.toString();
    startTransition(() => {
      router.push(qs ? `/admin/orders?${qs}` : "/admin/orders", {
        scroll: false,
      });
    });
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    navigate(activeStatus, query);
  }

  function clearSearch() {
    setQuery("");
    navigate(activeStatus, "");
  }

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      {/* Scrollable Status Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
        {tabs.map((tab) => {
          const active = activeStatus === tab.key;
          return (
            <Button
              key={tab.key || "ALL"}
              type="button"
              size="sm"
              variant="outline"
              disabled={isPending}
              onClick={() => navigate(tab.key, query)}
              className={cn(
                "h-8 shrink-0 rounded-full px-3.5 text-xs font-medium shadow-none transition-colors",
                active
                  ? "border-[#19120D] bg-[#19120D] text-white hover:bg-[#19120D]/90 hover:text-white"
                  : "border-border bg-white text-taupe hover:border-espresso/40 hover:text-espresso",
              )}
            >
              {tab.label}
              <span
                className={cn(
                  "ml-1.5 tabular-nums",
                  active ? "text-white/75" : "text-taupe/70",
                )}
              >
                ({tab.count})
              </span>
            </Button>
          );
        })}
      </div>

      {/* Search Input */}
      <form
        onSubmit={handleSearchSubmit}
        className="relative w-full shrink-0 lg:w-72"
      >
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-taupe" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search order no, phone, name..."
          className="h-9 rounded-full border-border bg-white pl-9 pr-8 text-xs placeholder:text-taupe/70 focus-visible:ring-espresso/15"
        />
        {query && (
          <button
            type="button"
            onClick={clearSearch}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-taupe hover:text-espresso"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </form>
    </div>
  );
}
