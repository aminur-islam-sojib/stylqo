import { Suspense } from "react";
import type { Metadata } from "next";
import { TrackOrderClient } from "@/components/store/Tracking/track-order-client";

export const metadata: Metadata = {
  title: "Track Order",
  description: "Check the live status of your STYLQO Cash on Delivery order.",
};

export default function TrackOrderPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 border-b border-border pb-6">
        <h1 className="font-serif text-4xl font-semibold text-espresso">
          Track Your Order
        </h1>
        <p className="mt-2 text-sm text-taupe">
          Enter your order number and the mobile number used during checkout.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="h-32 animate-pulse rounded-xl bg-secondary/60" />
        }
      >
        <TrackOrderClient />
      </Suspense>
    </div>
  );
}
