import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";

interface PriceDisplayProps {
  price: number;
  compareAtPrice?: number | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function PriceDisplay({
  price,
  compareAtPrice,
  size = "md",
  className,
}: PriceDisplayProps) {
  const hasDiscount =
    typeof compareAtPrice === "number" && compareAtPrice > price;
  const discountPct = hasDiscount
    ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
    : 0;

  return (
    <div className={cn("flex flex-wrap items-baseline gap-2", className)}>
      <span
        className={cn(
          "font-medium tabular-nums text-espresso",
          size === "sm" && "text-sm",
          size === "md" && "text-base",
          size === "lg" && "text-2xl font-semibold",
        )}
      >
        {formatBDT(price)}
      </span>

      {hasDiscount ? (
        <>
          <span
            className={cn(
              "tabular-nums text-taupe line-through",
              size === "lg" ? "text-base" : "text-xs",
            )}
          >
            {formatBDT(compareAtPrice)}
          </span>
          <span className="rounded bg-espresso/10 px-1.5 py-0.5 text-[11px] font-medium text-espresso">
            -{discountPct}%
          </span>
        </>
      ) : null}
    </div>
  );
}
