"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, LogOut, Search } from "lucide-react";

export function AdminTopbar({
  pendingCount = 0,
  onLogout,
}: {
  pendingCount?: number;
  onLogout?: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    // Order numbers go straight to /admin/orders; text queries search orders too
    router.push(`/admin/orders?q=${encodeURIComponent(q)}`);
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-white px-4 py-3.5 sm:px-6 lg:px-8">
      {/* Search Bar */}
      <form onSubmit={handleSearch} className="relative w-full max-w-md flex-1">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-taupe" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search orders, products..."
          className="h-10 w-full rounded-full border border-border bg-[#FAF9F7] pl-10 pr-4 text-sm text-espresso placeholder:text-taupe/70 outline-none transition focus:border-espresso/40 focus:bg-white focus:ring-2 focus:ring-espresso/8"
        />
      </form>

      {/* Right Icons */}
      <div className="flex items-center gap-1.5">
        <Link
          href="/admin/orders?status=PENDING"
          aria-label="Pending orders"
          className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-espresso transition hover:bg-surface"
        >
          <Bell className="h-4.75 w-4.75" />
          {pendingCount > 0 && (
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
          )}
        </Link>

        {onLogout ? (
          <button
            type="button"
            onClick={onLogout}
            aria-label="Sign out"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-espresso transition hover:bg-surface"
          >
            <LogOut className="h-4.75 w-4.75" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
