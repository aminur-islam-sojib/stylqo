import { Suspense } from "react";
import { prisma } from "@/server/db/prisma";
import { getDistricts } from "@/lib/bd-geo";
import { CheckoutClient } from "@/components/store/Checkout/checkout-client";

async function CheckoutLoader() {
  const [shippingZones, setting] = await Promise.all([
    prisma.shippingZone.findMany({
      where: { isActive: true },
      orderBy: { fee: "asc" },
      select: {
        id: true,
        name: true,
        fee: true,
        estimatedDays: true,
      },
    }),
    prisma.storeSetting.findFirst({
      select: { freeShippingMin: true },
    }),
  ]);

  const districts = getDistricts();

  return (
    <CheckoutClient
      shippingZones={shippingZones}
      freeShippingMin={setting?.freeShippingMin ?? 0}
      districts={districts}
    />
  );
}

export default function CheckoutPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <header className="mb-8 sm:mb-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-taupe">
          Checkout
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-espresso sm:text-5xl">
          Complete Your Order
        </h1>
        <p className="mt-2 text-sm text-taupe">
          Cash on Delivery across Bangladesh. Order in under a minute.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="h-[520px] animate-pulse rounded-2xl border border-border bg-surface/60 lg:col-span-7" />
            <div className="h-[360px] animate-pulse rounded-2xl border border-border bg-surface/60 lg:col-span-5" />
          </div>
        }
      >
        <CheckoutLoader />
      </Suspense>
    </main>
  );
}
