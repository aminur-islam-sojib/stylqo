"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, Menu, Search, ShoppingBag, User } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useCartStore } from "@/store/cart.store";

interface NavCategory {
  id: string;
  name: string;
  slug: string;
}

interface StoreHeaderProps {
  announcementBar?: string | null;
  categories: NavCategory[];
  isLoggedIn: boolean;
  cartCount?: number;
  wishlistCount?: number;
}

export function StoreHeader({
  announcementBar,
  categories,
  isLoggedIn,
  cartCount = 0,
  wishlistCount = 0,
}: StoreHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const [mounted, setMounted] = useState(false);
  const openCart = useCartStore((s) => s.openCart);
  const storeCount = useCartStore((s) =>
    s.items.reduce((sum, i) => sum + i.qty, 0),
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  const displayCount = mounted ? storeCount : cartCount;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur">
      {announcementBar ? (
        <div className="bg-espresso px-4 py-2 text-center text-xs tracking-wide text-ivory">
          {announcementBar}
        </div>
      ) : null}

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile menu + Desktop Nav */}
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex items-center justify-center rounded-md p-2 text-espresso hover:bg-secondary md:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Logo size="md" />

          <nav className="hidden items-center gap-6 md:flex">
            <Link
              href="/shop"
              className="text-sm font-medium text-espresso/80 transition hover:text-espresso"
            >
              Shop All
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/category/${cat.slug}`}
                className="text-sm font-medium text-espresso/80 transition hover:text-espresso"
              >
                {cat.name}
              </Link>
            ))}
            <Link
              href="/track-order"
              className="text-sm font-medium text-taupe transition hover:text-espresso"
            >
              Track Order
            </Link>
          </nav>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/shop?focus=search"
            className="rounded-md p-2 text-espresso hover:bg-secondary"
            aria-label="Search products"
          >
            <Search className="h-5 w-5" />
          </Link>

          <Link
            href="/wishlist"
            className="relative hidden rounded-md p-2 text-espresso hover:bg-secondary sm:inline-flex"
            aria-label={
              wishlistCount > 0
                ? `Wishlist, ${wishlistCount} saved items`
                : "Wishlist"
            }
          >
            <Heart className="h-5 w-5" />
            {wishlistCount > 0 ? (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-espresso px-1 text-[10px] font-medium text-ivory">
                {wishlistCount > 99 ? "99+" : wishlistCount}
              </span>
            ) : null}
          </Link>

          <Link
            href={isLoggedIn ? "/account" : "/login"}
            className="rounded-md p-2 text-espresso hover:bg-secondary"
            aria-label="Account"
          >
            <User className="h-5 w-5" />
          </Link>

          <button
            type="button"
            onClick={openCart}
            className="relative rounded-md p-2 text-espresso hover:bg-secondary"
            aria-label="Open cart"
          >
            <ShoppingBag className="h-5 w-5" />
            {displayCount > 0 ? (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-espresso px-1 text-[10px] font-medium text-ivory">
                {displayCount}
              </span>
            ) : null}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 bg-background">
          <SheetHeader className="border-b border-border pb-4 text-left">
            <SheetTitle>
              <Logo size="sm" />
            </SheetTitle>
          </SheetHeader>

          <nav className="mt-6 flex flex-col gap-3">
            <Link
              href="/shop"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-2 py-2 text-sm font-medium text-espresso hover:bg-secondary"
            >
              Shop All
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/category/${cat.slug}`}
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-2 py-2 text-sm font-medium text-espresso hover:bg-secondary"
              >
                {cat.name}
              </Link>
            ))}
            <Link
              href="/wishlist"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-between rounded-md px-2 py-2 text-sm font-medium text-espresso hover:bg-secondary"
            >
              Wishlist
              {wishlistCount > 0 ? (
                <span className="rounded-full bg-espresso px-2 py-0.5 text-xs text-ivory">
                  {wishlistCount > 99 ? "99+" : wishlistCount}
                </span>
              ) : null}
            </Link>
            <Link
              href="/track-order"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-2 py-2 text-sm font-medium text-taupe hover:bg-secondary"
            >
              Track Order
            </Link>
          </nav>
        </SheetContent>
      </Sheet>
    </header>
  );
}
