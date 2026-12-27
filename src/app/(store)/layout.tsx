import { prisma } from "@/server/db/prisma";
import { getSession } from "@/server/auth/session";
import { StoreHeader } from "@/components/store/store-header";
import { StoreFooter } from "@/components/store/store-footer";

export default async function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, categories, session] = await Promise.all([
    prisma.storeSetting.findUnique({ where: { id: "default" } }),
    prisma.category.findMany({
      where: { isActive: true, parentId: null },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true },
    }),
    getSession(),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <StoreHeader
        announcementBar={settings?.announcementBar}
        categories={categories}
        isLoggedIn={Boolean(session)}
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
