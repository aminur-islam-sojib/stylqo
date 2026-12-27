import { Suspense } from "react";
import { prisma } from "@/server/db/prisma";
import { getSession } from "@/server/auth/session";
import { StoreHeader } from "@/components/store/store-header";
import { StoreFooter } from "@/components/store/store-footer";

async function StoreShell({ children }: { children: React.ReactNode }) {
  const [settings, categories, session] = await Promise.all([
    prisma.storeSetting.findUnique({ where: { id: "default" } }),
    prisma.category.findMany({
      where: { isActive: true, parentId: null },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    getSession(),
  ]);
  const wishlistCount = session
    ? await prisma.wishlistItem.count({ where: { userId: session.sub } })
    : 0;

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
