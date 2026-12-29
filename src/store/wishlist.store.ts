"use client";

import { create } from "zustand";

interface WishlistStore {
  ids: string[];
  hydrated: boolean;
  setIds: (ids: string[]) => void;
}

export const useWishlistStore = create<WishlistStore>((set) => ({
  ids: [],
  hydrated: false,
  setIds: (ids) => set({ ids, hydrated: true }),
}));
