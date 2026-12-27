"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { toggleWishlistAction } from "@/server/actions/wishlist.actions";
import { cn } from "@/lib/utils";

export function CardWishlistButton({
  productId,
  initialWishlisted = false,
}: {
  productId: string;
  initialWishlisted?: boolean;
}) {
  const router = useRouter();
  const [wishlisted, setWishlisted] = useState(initialWishlisted);
  const [isPending, startTransition] = useTransition();

  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    startTransition(async () => {
      const res = await toggleWishlistAction(productId);
      if (!res.ok) {
        if (res.reason === "UNAUTHORIZED") {
          toast.info("Sign in to save items to your wishlist", {
            action: { label: "Sign in", onClick: () => router.push("/login") },
          });
          return;
        }
        toast.error("Could not update wishlist");
        return;
      }
      setWishlisted(res.wishlisted);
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
