"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { toggleWishlistAction } from "@/server/actions/wishlist.actions";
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
  const router = useRouter();
  const [wishlisted, setWishlisted] = useState(initialWishlisted);
  const [isPending, startTransition] = useTransition();

  function handleToggle() {
    startTransition(async () => {
      const result = await toggleWishlistAction(productId);
      if (!result.ok) {
        if (result.reason === "UNAUTHORIZED") {
          toast.info("Sign in to save items to your wishlist", {
            action: {
              label: "Sign in",
              onClick: () => router.push("/login"),
            },
          });
          return;
        }
        toast.error("Could not update wishlist");
        return;
      }

      setWishlisted(result.wishlisted);
      router.refresh();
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
