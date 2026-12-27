import { ShippingManager } from "@/components/admin/Shipping/shipping-manager";
import { prisma } from "@/server/db/prisma";

export default async function AdminShippingPage() {
  const zones = await prisma.shippingZone.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-espresso">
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
