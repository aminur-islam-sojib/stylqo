"use client";

import { useEffect } from "react";
import { useWishlistStore } from "@/store/wishlist.store";

export function WishlistHydrator({ initialIds }: { initialIds: string[] }) {
  const setIds = useWishlistStore((s) => s.setIds);

  useEffect(() => {
    setIds(initialIds);
  }, [initialIds, setIds]);

  return null;
}
