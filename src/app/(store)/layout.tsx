import { Suspense } from "react";
import { prisma } from "@/server/db/prisma";
import { getCurrentUser } from "@/server/auth/guards";
import { getWishlistIds } from "@/server/services/wishlist.service";
import { StoreHeader } from "@/components/store/Home/store-header";
import { StoreFooter } from "@/components/store/Home/store-footer";
import { WishlistHydrator } from "@/components/store/Wishlist/wishlist-hydrator";
import { StoreMotionProvider } from "@/components/store/motion/store-motion";

function ServiceUnavailable() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
      <div className="max-w-md w-full rounded-xl border p-8 shadow-sm">
        <h1 className="text-2xl font-semibold mb-2">
          We&apos;ll be right back
        </h1>
        <p className="text-muted-foreground mb-6 text-sm">
          Our store is temporarily unavailable while we reconnect to our
          services. Please refresh the page in a moment.
        </p>
        <a
          href=""
          className="inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity"
        >
          Try Again
        </a>
      </div>
    </div>
  );
}

function isNextDynamicSignal(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const name = "name" in error ? (error as { name?: unknown }).name : undefined;
  const code = "code" in error ? (error as { code?: unknown }).code : undefined;
  const digest = "digest" in error ? (error as { digest?: unknown }).digest : undefined;
  return (
    name === "AbortError" ||
    code === 20 ||
    digest === "HANGING_PROMISE_REJECTION" ||
    digest === "DYNAMIC_SERVER_USAGE" ||
    (typeof digest === "string" && digest.startsWith("NEXT_"))
  );
}

async function StoreShell({ children }: { children: React.ReactNode }) {
  const storeDataPromise = Promise.all([
    prisma.storeSetting.findUnique({ where: { id: "default" } }),
    prisma.category.findMany({
      where: { isActive: true, parentId: null },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  ]).catch((error) => {
    if (isNextDynamicSignal(error)) throw error;
    console.error("[StoreShell] Service connection failed:", error);
    return null;
  });

  const [storeData, user, wishlistIds] = await Promise.all([
    storeDataPromise,
    getCurrentUser().catch((error) => {
      if (isNextDynamicSignal(error)) throw error;
      console.error("[StoreShell] Failed to load current user:", error);
      return null;
    }),
    getWishlistIds().catch((error) => {
      if (isNextDynamicSignal(error)) throw error;
      console.error("[StoreShell] Failed to load wishlist:", error);
      return [] as string[];
    }),
  ]);
  if (!storeData) return <ServiceUnavailable />;

  const [settings, categories] = storeData;

  return (
    <StoreMotionProvider>
      <div className="flex min-h-screen flex-col">
      <WishlistHydrator initialIds={wishlistIds} />
      <StoreHeader
        announcementBar={settings?.announcementBar}
        categories={categories}
        isLoggedIn={Boolean(user)}
        wishlistCount={wishlistIds.length}
      />
      <main className="flex-1">{children}</main>
      <StoreFooter
        tagline={settings?.tagline}
        supportPhone={settings?.supportPhone}
        supportEmail={settings?.supportEmail}
        whatsappNumber={settings?.whatsappNumber}
      />
      </div>
    </StoreMotionProvider>
  );
}

export default function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <StoreShell>{children}</StoreShell>
    </Suspense>
  );
}
