import { Suspense } from "react";
import type { Metadata } from "next";
import { prisma } from "@/server/db/prisma";
import { getCurrentUser } from "@/server/auth/guards";
import { CheckoutClient } from "@/components/store/Checkout/checkout-client";

export const metadata: Metadata = {
  title: "Checkout",
};

async function CheckoutContent() {
  const [zones, settings, user] = await Promise.all([
    prisma.shippingZone.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, fee: true, estimatedDays: true },
    }),
    prisma.storeSetting.findUnique({
      where: { id: "default" },
      select: { freeShippingMin: true },
    }),
    getCurrentUser(),
  ]);

  return (
    <CheckoutClient
      shippingZones={zones}
      freeShippingMin={settings?.freeShippingMin ?? null}
      defaultName={user?.name ?? ""}
      defaultPhone={user?.phone ?? ""}
      defaultEmail={user?.email ?? ""}
    />
  );
}

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 border-b border-border pb-6">
        <h1 className="font-serif text-4xl font-semibold text-espresso">
          Checkout
        </h1>
        <p className="mt-2 text-sm text-taupe">
          No account needed. Pay Cash on Delivery when your parcel arrives.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-xl bg-secondary/60" />
        }
      >
        <CheckoutContent />
      </Suspense>
    </div>
  );
}
