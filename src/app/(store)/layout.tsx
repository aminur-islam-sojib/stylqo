import { Suspense } from "react";
import { prisma } from "@/server/db/prisma";
import { getSession } from "@/server/auth/session";
import { StoreHeader } from "@/components/store/Home/store-header";
import { StoreFooter } from "@/components/store/Home/store-footer";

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

async function StoreShell({ children }: { children: React.ReactNode }) {
  const storeDataPromise = Promise.all([
    prisma.storeSetting.findUnique({ where: { id: "default" } }),
    prisma.category.findMany({
      where: { isActive: true, parentId: null },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  ]).catch((error) => {
    console.error("[StoreShell] Service connection failed:", error);
    return null;
  });

  const [storeData, session] = await Promise.all([
    storeDataPromise,
    getSession(),
  ]);
  if (!storeData) return <ServiceUnavailable />;

  const [settings, categories] = storeData;
  let wishlistCount = 0;
  if (session) {
    try {
      wishlistCount = await prisma.wishlistItem.count({
        where: { userId: session.sub },
      });
    } catch (error) {
      console.error("[StoreShell] Service connection failed:", error);
      return <ServiceUnavailable />;
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <StoreHeader
        announcementBar={settings?.announcementBar}
        categories={categories}
        isLoggedIn={Boolean(session)}
        wishlistCount={wishlistCount}
      />
      <main className="flex-1">{children}</main>
      <StoreFooter
        tagline={settings?.tagline}
        supportPhone={settings?.supportPhone}
        supportEmail={settings?.supportEmail}
        whatsappNumber={settings?.whatsappNumber}
      />
    </div>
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
