import { prisma } from "@/server/db/prisma";
import { requireAdmin } from "@/server/auth/guards";
import { SettingsForm } from "@/components/admin/Settings/settings-form";

export const instant = false;

export default async function AdminSettingsPage() {
  await requireAdmin();

  const settings = await prisma.storeSetting.findUnique({
    where: { id: "default" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-sans text-3xl font-semibold text-espresso">
          Store Settings
        </h1>
        <p className="text-sm text-taupe">
          Manage branding, contact info, free-shipping threshold, and ad pixel
          IDs.
        </p>
      </div>

      <SettingsForm
        initial={{
          storeName: settings?.storeName ?? "STYLQO",
          tagline: settings?.tagline ?? "",
          supportPhone: settings?.supportPhone ?? "",
          whatsappNumber: settings?.whatsappNumber ?? "",
          supportEmail: settings?.supportEmail ?? "",
          announcementBar: settings?.announcementBar ?? "",
          facebookUrl: settings?.facebookUrl ?? "",
          instagramUrl: settings?.instagramUrl ?? "",
          metaPixelId: settings?.metaPixelId ?? "",
          gaMeasurementId: settings?.gaMeasurementId ?? "",
          freeShippingMin: settings?.freeShippingMin ?? null,
        }}
      />
    </div>
  );
}
