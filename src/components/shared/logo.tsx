import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  href?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}

const sizeClasses = {
  sm: "text-lg tracking-[0.22em]",
  md: "text-2xl tracking-[0.24em]",
  lg: "text-4xl tracking-[0.26em]",
};

export function Logo({ href = "/", className, size = "md" }: LogoProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-block font-serif font-semibold text-espresso transition-opacity hover:opacity-80",
        sizeClasses[size],
        className,
      )}
    >
      STYLQO
    </Link>
  );
}
