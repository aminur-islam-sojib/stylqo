import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { getMediaUrl } from "@/lib/format";

interface CollectionCardProps {
  collection: {
    name: string;
    slug: string;
    description: string | null;
    bannerKey: string | null;
  };
}

export function CollectionCard({ collection }: CollectionCardProps) {
  return (
    <Link
      href={`/collection/${collection.slug}`}
      className="group relative flex aspect-4/3 flex-col justify-end overflow-hidden rounded-xl border border-border bg-secondary p-5 transition hover:border-espresso/40 sm:p-6"
    >
      {collection.bannerKey ? (
        <>
          <Image
            src={getMediaUrl(collection.bannerKey)}
            alt={collection.name}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-linear-to-t from-espresso/80 via-espresso/25 to-transparent" />
        </>
      ) : (
        <div className="absolute inset-0 bg-linear-to-br from-secondary via-background to-accent/70" />
      )}

      <div className="relative z-10 flex items-end justify-between gap-3">
        <div>
          <h3
            className={`font-serif text-2xl font-semibold ${
              collection.bannerKey ? "text-ivory" : "text-espresso"
            }`}
          >
            {collection.name}
          </h3>
          {collection.description ? (
            <p
              className={`mt-1 line-clamp-2 text-xs ${
                collection.bannerKey ? "text-ivory/80" : "text-taupe"
              }`}
            >
              {collection.description}
            </p>
          ) : null}
        </div>

        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
            collection.bannerKey
              ? "bg-ivory/20 text-ivory backdrop-blur"
              : "bg-espresso text-ivory"
          }`}
        >
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}
