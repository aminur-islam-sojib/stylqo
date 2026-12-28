import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { TrackOrderClient } from "@/components/store/Tracking/track-order-client";

export const metadata: Metadata = {
  title: "Track Order",
  description: "Check the live status of your STYLQO Cash on Delivery order.",
};

export default function TrackOrderPage() {
  return (
    <div>
      {/* Full-width Hero — flush under navbar, matches /shop height */}
      <section className="relative overflow-hidden border-b border-border bg-[url('/images/Background.png')] bg-cover bg-center bg-no-repeat">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-6 px-4 py-10 sm:px-6 md:grid-cols-12 md:py-0 lg:min-h-85 lg:px-8">
          {/* Left: Title & Subtitle */}
          <div className="md:col-span-5 md:py-12 lg:py-14 animate-track-fade-up motion-reduce:animate-none">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-espresso/75">
              Order Tracking
            </p>
            <h1 className="mt-3 font-serif text-4xl font-semibold leading-[1.05] tracking-tight text-espresso sm:text-5xl">
              Track Your Order
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-taupe sm:text-base">
              Enter your order number and the mobile number used during
              checkout.
            </p>
            <span className="mt-5 block h-px w-12 bg-espresso/40" />
          </div>

          {/* Right: Animated Parcel Illustration */}
          <div className="md:col-span-7 flex  justify-center md:justify-end animate-track-fade-in motion-reduce:animate-none p-20">
            <div className="relative h-50 w-70 sm:h-58.75 sm:w-83.75 md:h-62.5 md:w-97.5 lg:h-60 lg:w-110 animate-track-float motion-reduce:animate-none">
              <Image
                src="/images/stylqo_package_tracking.svg"
                alt="STYLQO package delivery tracking"
                fill
                priority
                className="pointer-events-none select-none object-contain object-center md:object-right drop-shadow-[0_14px_24px_rgba(46,22,10,0.06)]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Tracking Form & Results */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <Suspense
          fallback={
            <div className="h-32 animate-pulse rounded-xl bg-secondary/60" />
          }
        >
          <TrackOrderClient />
        </Suspense>
      </div>
    </div>
  );
}
