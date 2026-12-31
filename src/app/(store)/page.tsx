import Link from "next/link";
import {
  ArrowRight,
  Headphones,
  RefreshCw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import {
  getCollectionProducts,
  getFeaturedCollections,
  getProductsForGrid,
} from "@/server/services/product.service";
import { getActiveHeroSlides } from "@/server/services/hero.service";
import { HeroCarousel } from "@/components/store/Home/hero-carousel";
import { CollectionCard } from "@/components/store/Home/collection-card";
import { ProductGrid } from "@/components/store/Home/product-grid";
import { FadeIn } from "@/components/store/motion/store-motion";

const TRUST_ITEMS = [
  {
    icon: Truck,
    title: "Cash on Delivery",
    description: "Pay when your parcel arrives",
  },
  {
    icon: ShieldCheck,
    title: "Quality Checked",
    description: "Inspected fabric & stitching",
  },
  {
    icon: RefreshCw,
    title: "Easy Exchange",
    description: "7-day size exchange policy",
  },
  {
    icon: Headphones,
    title: "24/7 Support",
    description: "We're here on WhatsApp & call",
  },
];

function EyebrowSectionHeader({
  eyebrow,
  title,
  href,
}: {
  eyebrow: string;
  title: string;
  href: string;
}) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-taupe">
          {eyebrow}
        </p>
        <h2 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-espresso sm:text-4xl">
          {title}
        </h2>
      </div>
      <Link
        href={href}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-espresso transition hover:text-espresso-soft"
      >
        View All
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

export default async function HomePage() {
  const [heroSlides, collections, newArrivals, bestSellers, fallbackLatest] =
    await Promise.all([
      getActiveHeroSlides(),
      getFeaturedCollections(),
      getCollectionProducts("new-arrivals", 4),
      getCollectionProducts("best-sellers", 4),
      getProductsForGrid({ sort: "newest", pageSize: 4 }),
    ]);

  const latestProducts =
    newArrivals.length > 0 ? newArrivals : fallbackLatest.items;

  return (
    <div className="bg-background">
      {/* 3-Slide Editorial Hero */}
      <HeroCarousel slides={heroSlides.length > 0 ? heroSlides : undefined} />

      {/* 4-Column Trust Strip with Vertical Hairlines */}
      <section className="border-b border-border bg-white">
        <FadeIn y={12} className="mx-auto grid max-w-7xl grid-cols-2 divide-border sm:grid-cols-4 sm:divide-x">
          {TRUST_ITEMS.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="flex items-center justify-center gap-3 px-4 py-6"
            >
              <Icon className="h-6 w-6 shrink-0 stroke-[1.4] text-espresso" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-espresso">
                  {title}
                </p>
                <p className="truncate text-xs text-taupe">{description}</p>
              </div>
            </div>
          ))}
        </FadeIn>
      </section>

      {/* Shop by Collection (4-Column Portrait Cards) */}
      {collections.length > 0 ? (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <FadeIn>
            <EyebrowSectionHeader
              eyebrow="Explore Our"
              title="Shop by Collection"
              href="/shop"
            />
          </FadeIn>
          <FadeIn delay={0.08} className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {collections.slice(0, 4).map((collection) => (
              <CollectionCard key={collection.id} collection={collection} />
            ))}
          </FadeIn>
        </section>
      ) : null}

      {/* New Arrivals */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <FadeIn>
          <EyebrowSectionHeader
            eyebrow="The Latest"
            title="New Arrivals"
            href="/collection/new-arrivals"
          />
        </FadeIn>
        <ProductGrid products={latestProducts} />
      </section>

      {/* Best Sellers */}
      {bestSellers.length > 0 ? (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <FadeIn>
            <EyebrowSectionHeader
              eyebrow="Our Favorites"
              title="Best Sellers"
              href="/collection/best-sellers"
            />
          </FadeIn>
          <ProductGrid products={bestSellers} />
        </section>
      ) : null}

      {/* Editorial COD Promo Banner */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
        <FadeIn>
        <div className="relative overflow-hidden rounded-2xl bg-linear-to-r from-[#2E160A] via-[#3F2618] to-[#594A3E] px-8 py-14 text-white sm:px-14 sm:py-16   bg-[url('/images/image.png')] bg-cover bg-center bg-no-repeat">
          <div className="max-w-lg">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-white/70">
              Nationwide Delivery
            </p>
            <h2 className="mt-3 font-serif text-3xl leading-tight sm:text-4xl font-medium">
              No prepay needed. Inspect confidence at your doorstep.
            </h2>
            <p className="mt-3 text-sm text-white/80">
              Order in under a minute as a guest and pay Cash on Delivery when
              your parcel arrives.
            </p>
            <Link
              href="/shop"
              className="mt-7 inline-flex items-center gap-2 rounded-lg bg-white px-6 py-2.5 text-sm font-medium text-espresso transition hover:bg-surface"
            >
              Shop Now
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
        </FadeIn>
      </section>
    </div>
  );
}
