import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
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
      className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-xl bg-surface p-5"
    >
      {collection.bannerKey ? (
        <Image
          src={getMediaUrl(collection.bannerKey)}
          alt={collection.name}
          fill
          sizes="(max-width: 768px) 50vw, 25vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="absolute inset-0 bg-linear-to-br from-[#EFECE8] via-[#E5E0D9] to-[#CFC7BC]" />
      )}

      {/* Bottom Scrim */}
      <div className="absolute inset-0 bg-linear-to-t from-espresso/80 via-espresso/20 to-transparent" />

      <div className="relative z-10 text-white">
        <h3 className="font-serif text-2xl font-semibold leading-tight">
          {collection.name}
        </h3>
        <span className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-white/90 transition-transform group-hover:translate-x-0.5">
          Shop Now
          <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </Link>
  );
}
