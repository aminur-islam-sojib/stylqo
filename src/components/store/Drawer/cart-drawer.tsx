"use client";

import Link from "next/link";
import Image from "next/image";
import { Minus, Plus, Shirt, ShoppingBag, Trash2 } from "lucide-react";
import { useCartStore } from "@/store/cart.store";
import { formatBDT, getMediaUrl } from "@/lib/format";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

export function CartDrawer() {
  const items = useCartStore((s) => s.items);
  const isOpen = useCartStore((s) => s.isOpen);
  const closeCart = useCartStore((s) => s.closeCart);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const totalCount = items.reduce((sum, item) => sum + item.qty, 0);

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && closeCart()}>
      <SheetContent
        side="right"
        className="flex w-full flex-col bg-background sm:max-w-md p-5"
      >
        <SheetHeader className="border-b border-border pb-4 text-left">
          <SheetTitle className="flex items-center gap-2 font-serif text-2xl text-espresso">
            Your Bag
            {totalCount > 0 ? (
              <span className="font-sans text-sm font-normal text-taupe">
                ({totalCount})
              </span>
            ) : null}
          </SheetTitle>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center ">
            <ShoppingBag className="h-10 w-10 stroke-[1.25] text-taupe/70" />
            <p className="font-serif text-xl text-espresso">
              Your bag is empty
            </p>
            <p className="max-w-xs text-xs text-taupe">
              Add your favorite pieces and pay Cash on Delivery when they
              arrive.
            </p>
            <Link
              href="/shop"
              onClick={closeCart}
              className="mt-2 rounded-md bg-espresso px-5 py-2.5 text-sm font-medium text-ivory transition hover:bg-espresso-soft"
            >
              Browse Shop
            </Link>
          </div>
        ) : (
          <>
            {/* Scrollable Items */}
            <div className="flex-1 space-y-4 overflow-y-auto py-4">
              {items.map((item) => (
                <div
                  key={item.variantId}
                  className="flex gap-3 rounded-lg border border-border bg-card p-3"
                >
                  <Link
                    href={`/product/${item.slug}`}
                    onClick={closeCart}
                    className="relative h-24 w-18 shrink-0 overflow-hidden rounded-md bg-secondary/60"
                  >
                    {item.imageKey ? (
                      <Image
                        src={getMediaUrl(item.imageKey)}
                        alt={item.name}
                        fill
                        sizes="72px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-taupe/70">
                        <Shirt className="h-5 w-5" />
                      </div>
                    )}
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/product/${item.slug}`}
                          onClick={closeCart}
                          className="line-clamp-2 text-sm font-medium leading-snug text-espresso hover:underline"
                        >
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.variantId)}
                          aria-label={`Remove ${item.name}`}
                          className="rounded p-1 text-taupe transition hover:bg-secondary hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="mt-0.5 text-xs text-taupe">
                        {item.color} / {item.size}
                      </p>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-md border border-border bg-background">
                        <button
                          type="button"
                          onClick={() =>
                            updateQty(item.variantId, item.qty - 1)
                          }
                          aria-label="Decrease quantity"
                          className="flex h-7 w-7 items-center justify-center text-espresso hover:bg-secondary"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-medium tabular-nums text-espresso">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          disabled={item.qty >= item.maxStock}
                          onClick={() =>
                            updateQty(item.variantId, item.qty + 1)
                          }
                          aria-label="Increase quantity"
                          className="flex h-7 w-7 items-center justify-center text-espresso hover:bg-secondary disabled:opacity-40"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <span className="text-sm font-medium tabular-nums text-espresso">
                        {formatBDT(item.price * item.qty)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-taupe">Subtotal</span>
                <span className="text-base font-semibold tabular-nums text-espresso">
                  {formatBDT(subtotal)}
                </span>
              </div>
              <p className="text-[11px] text-taupe">
                Delivery charge calculated at checkout. Cash on Delivery only.
              </p>
              <Link
                href="/checkout"
                onClick={closeCart}
                className="flex h-11 w-full items-center justify-center rounded-md bg-espresso text-sm font-medium text-ivory transition hover:bg-espresso-soft"
              >
                Proceed to Checkout
              </Link>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
