"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { MAX_QTY_PER_VARIANT } from "@/lib/order-rules";

export interface CartItemSnapshot {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  size: string;
  color: string;
  price: number; // Display only — server always re-verifies at checkout!
  imageKey: string | null;
  qty: number;
  maxStock: number;
}

interface CartState {
  items: CartItemSnapshot[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: Omit<CartItemSnapshot, "qty">, qty?: number) => void;
  updateQty: (variantId: string, qty: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,

      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),

      addItem: (incoming, qty = 1) =>
        set((state) => {
          const safeQty = Math.max(1, qty);
          const existing = state.items.find(
            (i) => i.variantId === incoming.variantId,
          );

          if (existing) {
            const nextQty = Math.min(incoming.maxStock, MAX_QTY_PER_VARIANT, existing.qty + safeQty);
            return {
              isOpen: true,
              items: state.items.map((i) =>
                i.variantId === incoming.variantId
                  ? {
                      ...i,
                      price: incoming.price,
                      maxStock: incoming.maxStock,
                      imageKey: incoming.imageKey ?? i.imageKey,
                      qty: nextQty,
                    }
                  : i,
              ),
            };
          }

          return {
            isOpen: true,
            items: [
              ...state.items,
              {
                ...incoming,
                qty: Math.min(incoming.maxStock, MAX_QTY_PER_VARIANT, safeQty),
              },
            ],
          };
        }),

      updateQty: (variantId, qty) =>
        set((state) => {
          if (qty <= 0) {
            return {
              items: state.items.filter((i) => i.variantId !== variantId),
            };
          }
          return {
            items: state.items.map((i) =>
              i.variantId === variantId
                ? { ...i, qty: Math.min(i.maxStock, MAX_QTY_PER_VARIANT, qty) }
                : i,
            ),
          };
        }),

      removeItem: (variantId) =>
        set((state) => ({
          items: state.items.filter((i) => i.variantId !== variantId),
        })),

      clearCart: () => set({ items: [] }),
    }),
    {
      name: "stylqo-cart",
      // Don't persist open/closed drawer UI state across reloads
      partialize: (state) => ({ items: state.items }),
    },
  ),
);
