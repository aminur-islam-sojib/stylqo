"use client";

import { useTransition } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { MAX_WISHLIST_ITEMS } from "@/lib/wishlist-cookie";
import { toggleWishlistAction } from "@/server/actions/wishlist.actions";
import { useWishlistStore } from "@/store/wishlist.store";
import { cn } from "@/lib/utils";

interface WishlistButtonProps {
  productId: string;
  initialWishlisted?: boolean;
  className?: string;
}

export function WishlistButton({
  productId,
  initialWishlisted = false,
  className,
}: WishlistButtonProps) {
  const hydrated = useWishlistStore((s) => s.hydrated);
  const storeWishlisted = useWishlistStore((s) => s.ids.includes(productId));
  const setIds = useWishlistStore((s) => s.setIds);
  const [isPending, startTransition] = useTransition();

  const wishlisted = hydrated ? storeWishlisted : initialWishlisted;

  function handleToggle() {
    startTransition(async () => {
      const result = await toggleWishlistAction(productId);
      if (!result.ok) {
        if (result.reason === "LIMIT_REACHED") {
          toast.error(`You can save up to ${MAX_WISHLIST_ITEMS} items`);
          return;
        }
        toast.error("Could not update wishlist");
        return;
      }

      setIds(result.ids);
      toast.success(
        result.wishlisted ? "Saved to wishlist" : "Removed from wishlist",
      );
    });
  }

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={handleToggle}
      aria-label={wishlisted ? "Remove from wishlist" : "Save to wishlist"}
      className={cn(
        "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-md border bg-card transition disabled:opacity-60",
        wishlisted
          ? "border-espresso text-espresso"
          : "border-border text-espresso hover:border-espresso",
        className,
      )}
    >
      <Heart className={cn("h-5 w-5", wishlisted && "fill-espresso")} />
    </button>
  );
}
