/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { useCartStore } from "@/store/cart.store";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { CartDrawer } from "../Drawer/cart-drawer";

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
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [mounted, setMounted] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  const openCart = useCartStore((s) => s.openCart);
  const storeCount = useCartStore((s) =>
    s.items.reduce((sum, i) => sum + i.qty, 0),
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    const updateHeaderHeight = () => {
      document.documentElement.style.setProperty(
        "--store-header-height",
        `${header.getBoundingClientRect().height}px`,
      );
    };
    const resizeObserver = new ResizeObserver(updateHeaderHeight);
    resizeObserver.observe(header);
    updateHeaderHeight();

    return () => {
      resizeObserver.disconnect();
      document.documentElement.style.removeProperty("--store-header-height");
    };
  }, []);

  const displayCount = mounted ? storeCount : cartCount;

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur"
    >
      {announcementBar && showAnnouncement ? (
        <div className="relative bg-espresso px-10 py-2 text-center text-xs font-medium tracking-wide text-white">
          <span>{announcementBar}</span>
          <button
            type="button"
            onClick={() => setShowAnnouncement(false)}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-0.5 text-white/75 transition hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      <div className="mx-auto grid h-16 max-w-7xl grid-cols-3 items-center px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile toggle + Logo */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex items-center justify-center rounded-md p-2 text-espresso hover:bg-secondary md:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Logo size="md" />
        </div>

        {/* Center: Navigation */}
        <nav className="hidden items-center justify-center gap-7 md:flex">
          <Link
            href="/shop"
            className="text-sm font-medium text-espresso/85 transition hover:text-espresso"
          >
            Shop All
          </Link>
          {categories.slice(0, 3).map((cat) => (
            <Link
              key={cat.id}
              href={`/category/${cat.slug}`}
              className="text-sm font-medium text-espresso/85 transition hover:text-espresso"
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

        {/* Right: Utility Icons */}
        <div className="flex items-center justify-end gap-1 sm:gap-2">
          <Link
            href="/shop?focus=search"
            className="rounded-md p-2 text-espresso transition hover:bg-secondary"
            aria-label="Search products"
          >
            <Search className="h-4.75 w-4.75 stroke-[1.75]" />
          </Link>

          <Link
            href="/wishlist"
            className="relative hidden rounded-md p-2 text-espresso transition hover:bg-secondary sm:inline-flex"
            aria-label="Wishlist"
          >
            <Heart className="h-4.75 w-4.75 stroke-[1.75]" />
            {wishlistCount > 0 ? (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-espresso px-1 text-[10px] font-semibold text-white">
                {wishlistCount}
              </span>
            ) : null}
          </Link>

          <Link
            href={isLoggedIn ? "/account" : "/login"}
            className="rounded-md p-2 text-espresso transition hover:bg-secondary"
            aria-label="Account"
          >
            <User className="h-4.75 w-4.75 stroke-[1.75]" />
          </Link>

          <button
            type="button"
            onClick={openCart}
            className="relative rounded-md p-2 text-espresso transition hover:bg-secondary"
            aria-label="Open cart"
          >
            <ShoppingBag className="h-4.75 w-4.75 stroke-[1.75]" />
            {displayCount > 0 ? (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-espresso px-1 text-[10px] font-semibold text-white">
                {displayCount}
              </span>
            ) : null}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 bg-background">
          <SheetHeader className="border-b border-border pb-4 text-left">
            <SheetTitle>
              <Logo size="sm" />
            </SheetTitle>
          </SheetHeader>

          <nav className="mt-6 flex flex-col gap-2">
            <Link
              href="/shop"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-medium text-espresso hover:bg-secondary"
            >
              Shop All
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/category/${cat.slug}`}
                onClick={() => setMobileOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-medium text-espresso hover:bg-secondary"
              >
                {cat.name}
              </Link>
            ))}
            <Link
              href="/wishlist"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-medium text-espresso hover:bg-secondary"
            >
              Wishlist
            </Link>
            <Link
              href="/track-order"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-medium text-taupe hover:bg-secondary"
            >
              Track Order
            </Link>
          </nav>
        </SheetContent>
      </Sheet>

      <CartDrawer />
    </header>
  );
}
