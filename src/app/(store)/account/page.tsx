import { Suspense } from "react";
import Link from "next/link";
import { Heart, LogOut, Package } from "lucide-react";
import type { Metadata } from "next";
import { prisma } from "@/server/db/prisma";
import { requireUser } from "@/server/auth/guards";
import { getWishlistIds } from "@/server/services/wishlist.service";
import { logoutAction } from "@/server/actions/auth.actions";
import { formatBDT } from "@/lib/format";
import { OrderStatusBadge } from "@/components/admin/order-status-badge";
import { AccountSettings } from "@/components/store/Account/account-settings";

export const metadata: Metadata = {
  title: "My Account",
};

async function AccountContent() {
  const user = await requireUser("/account");

  const [orders, wishlistIds] = await Promise.all([
    prisma.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        orderNo: true,
        total: true,
        orderStatus: true,
        createdAt: true,
        items: { select: { qty: true } },
      },
    }),
    getWishlistIds(),
  ]);
  const wishlistCount = wishlistIds.length;

  return (
    <div className="space-y-8">
      {/* Profile Summary & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-6">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-espresso">
            {user.name}
          </h2>
          <p className="text-sm text-taupe">
            {user.email}
            {user.phone ? ` · ${user.phone}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/wishlist"
            className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-3.5 py-2 text-xs font-medium text-espresso transition hover:border-espresso"
          >
            <Heart className="h-3.5 w-3.5" />
            Wishlist ({wishlistCount})
          </Link>

          <form action={logoutAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-3.5 py-2 text-xs font-medium text-taupe transition hover:border-espresso hover:text-espresso"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </form>
        </div>
      </div>

      {/* Order History */}
      <section className="space-y-4">
        <h3 className="font-serif text-2xl font-semibold text-espresso">
          Order History
        </h3>

        {orders.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/50 px-6 py-14 text-center">
            <Package className="h-8 w-8 stroke-[1.25] text-taupe/70" />
            <p className="mt-3 font-serif text-xl text-espresso">
              No orders yet
            </p>
            <p className="mt-1 text-xs text-taupe">
              Orders placed while signed in will appear here.
            </p>
            <Link
              href="/shop"
              className="mt-4 rounded-md bg-espresso px-5 py-2 text-sm font-medium text-ivory transition hover:bg-espresso-soft"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => {
              const itemCount = order.items.reduce((sum, i) => sum + i.qty, 0);
              return (
                <div
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-sm font-semibold text-espresso">
                        {order.orderNo}
                      </span>
                      <OrderStatusBadge status={order.orderStatus} />
                    </div>
                    <p className="text-xs text-taupe">
                      {order.createdAt.toLocaleDateString("en-BD", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}{" "}
                      · {itemCount} {itemCount === 1 ? "item" : "items"}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="text-sm font-semibold tabular-nums text-espresso">
                      {formatBDT(order.total)}
                    </span>
                    <Link
                      href={`/account/orders/${encodeURIComponent(order.orderNo)}`}
                      className="rounded-md border border-border px-3 py-1.5 text-xs font-medium text-espresso transition hover:border-espresso"
                    >
                      View Order
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Profile & Password Settings */}
      <AccountSettings
        initialName={user.name}
        initialPhone={user.phone ?? ""}
        email={user.email}
      />
    </div>
  );
}

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 border-b border-border pb-6">
        <h1 className="font-serif text-4xl font-semibold text-espresso">
          My Account
        </h1>
        <p className="mt-2 text-sm text-taupe">
          Manage your profile, wishlist, and Cash on Delivery orders.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-xl bg-secondary/60" />
        }
      >
        <AccountContent />
      </Suspense>
    </div>
  );
}
