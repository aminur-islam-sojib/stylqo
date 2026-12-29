/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { useCartStore } from "@/store/cart.store";
import { useWishlistStore } from "@/store/wishlist.store";
import { cn } from "@/lib/utils";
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
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [mounted, setMounted] = useState(false);

  const openCart = useCartStore((s) => s.openCart);
  const storeCount = useCartStore((s) =>
    s.items.reduce((sum, i) => sum + i.qty, 0),
  );
  const wishlistHydrated = useWishlistStore((s) => s.hydrated);
  const wishlistStoreCount = useWishlistStore((s) => s.ids.length);

  useEffect(() => {
    setMounted(true);
  }, []);

  const displayCount = mounted ? storeCount : cartCount;
  const displayWishlistCount =
    mounted && wishlistHydrated ? wishlistStoreCount : wishlistCount;

  const isActive = (href: string) => {
    if (href === "/shop") return pathname === "/shop";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const desktopLinkCls = (active: boolean) =>
    cn(
      "relative whitespace-nowrap py-1 text-sm font-medium transition-colors",
      "after:absolute after:bottom-0 after:left-0 after:h-[1.5px] after:w-full after:origin-left after:bg-espresso after:transition-transform after:duration-200",
      active
        ? "text-espresso after:scale-x-100"
        : "text-espresso/65 hover:text-espresso after:scale-x-0 hover:after:scale-x-100",
    );

  const mobileLinkCls = (active: boolean) =>
    cn(
      "flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm transition-colors",
      active
        ? "bg-secondary font-semibold text-espresso"
        : "font-medium text-espresso/80 hover:bg-secondary/70 hover:text-espresso",
    );

  const accountHref = isLoggedIn ? "/account" : "/login";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur">
      {announcementBar && showAnnouncement ? (
        <div className="relative bg-espresso px-9 py-2 text-center text-[11px] font-medium tracking-wide text-white sm:px-10 sm:text-xs">
          <span className="line-clamp-1">{announcementBar}</span>
          <button
            type="button"
            onClick={() => setShowAnnouncement(false)}
            aria-label="Dismiss announcement"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-white/75 transition hover:text-white sm:right-3"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* Mobile: flex justify-between (no empty middle column) | Desktop: 3-col centered nav */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 md:grid md:grid-cols-3 lg:px-8">
        {/* Left: Mobile toggle + Logo */}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-espresso transition hover:bg-secondary md:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Logo size="md" />
        </div>

        {/* Center: Desktop Navigation */}
        <nav className="hidden items-center justify-center gap-5 md:flex lg:gap-7">
          <Link href="/shop" className={desktopLinkCls(isActive("/shop"))}>
            Shop All
          </Link>
          {categories.slice(0, 3).map((cat) => {
            const href = `/category/${cat.slug}`;
            return (
              <Link
                key={cat.id}
                href={href}
                className={desktopLinkCls(isActive(href))}
              >
                {cat.name}
              </Link>
            );
          })}
          <Link
            href="/track-order"
            className={desktopLinkCls(isActive("/track-order"))}
          >
            Track Order
          </Link>
        </nav>

        {/* Right: Utility Icons */}
        <div className="flex shrink-0 items-center justify-end gap-0.5 sm:gap-1.5">
          <Link
            href="/shop?focus=search"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-espresso transition hover:bg-secondary"
            aria-label="Search products"
          >
            <Search className="h-4.75 w-4.75 stroke-[1.75]" />
          </Link>

          <Link
            href="/wishlist"
            className={cn(
              "relative hidden h-9 w-9 items-center justify-center rounded-md text-espresso transition hover:bg-secondary sm:inline-flex",
              isActive("/wishlist") && "bg-secondary",
            )}
            aria-label="Wishlist"
          >
            <Heart
              className={cn(
                "h-4.75 w-4.75 stroke-[1.75]",
                isActive("/wishlist") && "fill-espresso",
              )}
            />
            {displayWishlistCount > 0 ? (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-espresso px-1 text-[10px] font-semibold text-white">
                {displayWishlistCount}
              </span>
            ) : null}
          </Link>
          <Link
            href={accountHref}
            className={cn(
              "inline-flex h-9 w-9 items-center justify-center rounded-md text-espresso transition hover:bg-secondary",
              isActive(accountHref) && "bg-secondary",
            )}
            aria-label="Account"
          >
            <User className="h-4.75 w-4.75 stroke-[1.75]" />
          </Link>

          <button
            type="button"
            onClick={openCart}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-md text-espresso transition hover:bg-secondary"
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
        <SheetContent side="left" className="w-[min(82vw,300px)] bg-background">
          <SheetHeader className="border-b border-border pb-4 text-left">
            <SheetTitle>
              <Logo size="sm" />
            </SheetTitle>
          </SheetHeader>

          <nav className="mt-5 flex flex-col gap-1">
            <Link
              href="/shop"
              onClick={() => setMobileOpen(false)}
              className={mobileLinkCls(isActive("/shop"))}
            >
              Shop All
            </Link>
            {categories.map((cat) => {
              const href = `/category/${cat.slug}`;
              return (
                <Link
                  key={cat.id}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className={mobileLinkCls(isActive(href))}
                >
                  {cat.name}
                </Link>
              );
            })}

            <div className="my-3 h-px bg-border/80" />

            <Link
              href="/wishlist"
              onClick={() => setMobileOpen(false)}
              className={mobileLinkCls(isActive("/wishlist"))}
            >
              <span>Wishlist</span>
              {displayWishlistCount > 0 ? (
                <span className="rounded-full bg-espresso px-2 py-0.5 text-[10px] font-semibold text-white">
                  {displayWishlistCount}
                </span>
              ) : null}
            </Link>
            <Link
              href="/track-order"
              onClick={() => setMobileOpen(false)}
              className={mobileLinkCls(isActive("/track-order"))}
            >
              Track Order
            </Link>
            <Link
              href={accountHref}
              onClick={() => setMobileOpen(false)}
              className={mobileLinkCls(isActive(accountHref))}
            >
              {isLoggedIn ? "My Account" : "Sign In"}
            </Link>
          </nav>
        </SheetContent>
      </Sheet>

      <CartDrawer />
    </header>
  );
}
