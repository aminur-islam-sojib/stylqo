"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  FolderTree,
  Images,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Tag,
  Truck,
  Users,
} from "lucide-react";
import { logoutAction } from "@/server/actions/auth.actions";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/collections", label: "Collections", icon: Layers },
  { href: "/admin/hero", label: "Hero Slides", icon: Images },
  { href: "/admin/shipping", label: "Shipping", icon: Truck },
  { href: "/admin/coupons", label: "Coupons", icon: Tag },
  { href: "/admin/users", label: "Users", icon: Users, adminOnly: true },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

interface AdminSidebarProps {
  adminName?: string;
  adminEmail?: string;
  adminRole?: string;
  pendingCount?: number;
  lowStockCount?: number;
}

function SidebarBody({
  adminName = "Admin",
  adminEmail,
  adminRole,
  pendingCount = 0,
  lowStockCount = 0,
  onNavigate,
}: AdminSidebarProps & { onNavigate?: () => void }) {
  const pathname = usePathname();
  const initials = adminName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex h-full flex-col bg-[#19120D] text-white/80">
      {/* Brand */}
      <div className="px-6 pt-7 pb-6">
        <Link
          href="/admin"
          onClick={onNavigate}
          className="font-sans text-2xl font-medium tracking-[0.22em] text-white"
        >
          STYLQO
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3">
        {NAV_ITEMS.filter((item) => !item.adminOnly || adminRole === "ADMIN").map((item) => {
          const Icon = item.icon;
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-white/12 text-white"
                  : "text-white/65 hover:bg-white/6 hover:text-white",
              )}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4.5 w-4.5 shrink-0" />
                {item.label}
              </span>

              {item.href === "/admin/orders" && pendingCount > 0 && (
                <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                  {pendingCount}
                </span>
              )}
              {item.href === "/admin/products" && lowStockCount > 0 && (
                <span className="rounded-full bg-rose-400/20 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                  {lowStockCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Live Store Card */}
      <div className="p-4">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="text-sm font-medium leading-snug text-white">
            {lowStockCount > 0
              ? `${lowStockCount} variants running low`
              : "Storefront is live"}
          </p>
          <p className="mt-1 text-xs text-white/55">
            {lowStockCount > 0
              ? "Restock soon to avoid missed COD orders."
              : "Preview your latest updates live."}
          </p>
          <Link
            href={lowStockCount > 0 ? "/admin/products" : "/"}
            onClick={onNavigate}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/15"
          >
            {lowStockCount > 0 ? "Check Stock" : "View Store"}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Profile Footer & Sign out */}
        <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs font-semibold text-white">
              {initials || "A"}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">
                {adminName}
              </p>
              {adminEmail && (
                <p className="truncate text-[11px] text-white/50">
                  {adminEmail}
                </p>
              )}
            </div>
          </div>

          <form action={logoutAction}>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-white/80 transition hover:bg-white/12 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function AdminSidebar(props: AdminSidebarProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Mobile trigger (place cleanly at top-left on small screens) */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open admin menu"
        className="fixed bottom-4 left-4 z-40 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#19120D] text-white shadow-lg lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarBody {...props} />
        </div>
      </aside>

      {/* Mobile Drawer */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="left"
          className="w-68 border-r-0 bg-[#19120D] p-0 text-white"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>STYLQO Admin Navigation</SheetTitle>
          </SheetHeader>
          <SidebarBody {...props} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </>
  );
}
