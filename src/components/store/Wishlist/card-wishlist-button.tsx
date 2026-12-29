"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { MAX_WISHLIST_ITEMS } from "@/lib/wishlist-cookie";
import { toggleWishlistAction } from "@/server/actions/wishlist.actions";
import { useWishlistStore } from "@/store/wishlist.store";
import { cn } from "@/lib/utils";

export function CardWishlistButton({
  productId,
  initialWishlisted = false,
}: {
  productId: string;
  initialWishlisted?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useWishlistStore((s) => s.hydrated);
  const storeWishlisted = useWishlistStore((s) => s.ids.includes(productId));
  const setIds = useWishlistStore((s) => s.setIds);
  const [isPending, startTransition] = useTransition();

  const wishlisted = hydrated ? storeWishlisted : initialWishlisted;

  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    startTransition(async () => {
      const res = await toggleWishlistAction(productId);
      if (!res.ok) {
        if (res.reason === "LIMIT_REACHED") {
          toast.error(`You can save up to ${MAX_WISHLIST_ITEMS} items`);
          return;
        }
        toast.error("Could not update wishlist");
        return;
      }

      setIds(res.ids);
      if (pathname === "/wishlist") {
        router.refresh();
      }
      toast.success(
        res.wishlisted ? "Saved to wishlist" : "Removed from wishlist",
      );
    });
  }

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleClick}
      aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
      className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-espresso shadow-sm transition hover:scale-105 disabled:opacity-60"
    >
      <Heart
        className={cn("h-4 w-4 stroke-[1.75]", wishlisted && "fill-espresso")}
      />
    </button>
  );
}
