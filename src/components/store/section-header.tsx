import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
}

export function SectionHeader({
  title,
  subtitle,
  href,
  linkLabel = "View All",
}: SectionHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
      <div>
        <h2 className="font-serif text-3xl font-semibold tracking-tight text-espresso sm:text-4xl">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-1.5 text-sm text-taupe">{subtitle}</p>
        ) : null}
      </div>

      {href ? (
        <Link
          href={href}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-espresso transition hover:text-espresso-soft"
        >
          {linkLabel}
          <ArrowRight className="h-4 w-4" />
        </Link>
      ) : null}
    </div>
  );
}
