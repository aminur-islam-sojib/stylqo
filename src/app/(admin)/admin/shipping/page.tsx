import { ShippingManager } from "@/components/admin/Shipping/shipping-manager";
import { requireAdmin } from "@/server/auth/guards";
import { prisma } from "@/server/db/prisma";

export const instant = false;

export default async function AdminShippingPage() {
  await requireAdmin();

  const zones = await prisma.shippingZone.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-sans text-3xl font-semibold text-espresso">
          Shipping Zones
        </h1>
        <p className="text-sm text-taupe">
          Configure Cash on Delivery fees for Inside Dhaka, Sub-urban, and
          Outside Dhaka.
        </p>
      </div>
      <ShippingManager zones={zones} />
    </div>
  );
}
