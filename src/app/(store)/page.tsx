import Link from "next/link";
import { ArrowRight, RefreshCw, ShieldCheck, Truck } from "lucide-react";
import {
  getCollectionProducts,
  getFeaturedCollections,
  getProductsForGrid,
} from "@/server/services/product.service";
import { SectionHeader } from "@/components/store/section-header";
import { CollectionCard } from "@/components/store/collection-card";
import { ProductGrid } from "@/components/store/product-grid";

const TRUST_ITEMS = [
  {
    icon: Truck,
    title: "Cash on Delivery",
    description: "Pay when your parcel arrives, anywhere in Bangladesh.",
  },
  {
    icon: RefreshCw,
    title: "Easy Size Exchange",
    description: "Hassle-free exchange within 7 days of delivery.",
  },
  {
    icon: ShieldCheck,
    title: "Quality Checked",
    description: "Every piece inspected for fabric, stitching, and fit.",
  },
];

export default async function HomePage() {
  const [collections, newArrivals, bestSellers, fallbackLatest] =
    await Promise.all([
      getFeaturedCollections(),
      getCollectionProducts("new-arrivals", 4),
      getCollectionProducts("best-sellers", 4),
      getProductsForGrid({ sort: "newest", pageSize: 4 }),
    ]);

  const latestProducts =
    newArrivals.length > 0 ? newArrivals : fallbackLatest.items;

  return (
    <div>
      {/* Hero Banner */}
      <section className="border-b border-border bg-linear-to-b from-secondary/70 via-background to-background">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-[0.25em] text-taupe">
              Everyday Refined Essentials
            </p>
            <h1 className="mt-4 font-serif text-5xl font-semibold leading-[1.05] tracking-tight text-espresso sm:text-6xl lg:text-7xl">
              Quiet style, built for daily wear.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-taupe sm:text-lg">
              Thoughtfully cut tees, breathable shirts, and minimalist kurtis
              crafted for comfort in warm weather—delivered Cash on Delivery
              nationwide.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-md bg-espresso px-6 py-3 text-sm font-medium text-ivory transition hover:bg-espresso-soft"
              >
                Shop Collection
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/collection/new-arrivals"
                className="inline-flex items-center rounded-md border border-espresso/30 bg-card px-6 py-3 text-sm font-medium text-espresso transition hover:border-espresso"
              >
                New Arrivals
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* COD Trust Strip */}
      <section className="border-b border-border bg-card/60">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-8 sm:grid-cols-3 sm:px-6 lg:px-8">
          {TRUST_ITEMS.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-espresso">
                <Icon className="h-5 w-5 stroke-[1.5]" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-espresso">{title}</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-taupe">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Collections */}
      {collections.length > 0 ? (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <SectionHeader
            title="Shop by Collection"
            subtitle="Curated drops designed to mix and match effortlessly."
            href="/shop"
          />
          <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-3">
            {collections.map((collection) => (
              <CollectionCard key={collection.id} collection={collection} />
            ))}
          </div>
        </section>
      ) : null}

      {/* New Arrivals */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <SectionHeader
          title="New Arrivals"
          subtitle="Fresh pieces just added to the store."
          href="/collection/new-arrivals"
        />
        <ProductGrid products={latestProducts} />
      </section>

      {/* Best Sellers */}
      {bestSellers.length > 0 ? (
        <section className="border-t border-border bg-secondary/35">
          <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
            <SectionHeader
              title="Best Sellers"
              subtitle="Most-loved staples ordered again and again."
              href="/collection/best-sellers"
            />
            <ProductGrid products={bestSellers} />
          </div>
        </section>
      ) : null}

      {/* Editorial Brand Band */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-espresso px-6 py-14 text-center text-ivory sm:px-12">
          <p className="text-xs uppercase tracking-[0.25em] text-ivory/70">
            The STYLQO Promise
          </p>
          <h2 className="mx-auto mt-3 max-w-xl font-serif text-3xl font-medium sm:text-4xl">
            No prepay needed. Inspect confidence at your doorstep.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ivory/80">
            Order in under a minute as a guest—pay Cash on Delivery once your
            parcel reaches you.
          </p>
          <Link
            href="/shop"
            className="mt-7 inline-flex items-center gap-2 rounded-md bg-ivory px-6 py-3 text-sm font-medium text-espresso transition hover:bg-secondary"
          >
            Browse All Products
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
