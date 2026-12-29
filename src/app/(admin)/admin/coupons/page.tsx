import { CouponsManager } from "@/components/admin/Coupons/coupons-manager";
import { requireAdmin } from "@/server/auth/guards";
import { prisma } from "@/server/db/prisma";

export const instant = false;

export default async function AdminCouponsPage() {
  await requireAdmin();

  const coupons = await prisma.coupon.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-sans text-3xl font-semibold text-espresso">
          Coupons
        </h1>
        <p className="text-sm text-taupe">
          Create percentage or fixed BDT discount codes for checkout.
        </p>
      </div>
      <CouponsManager
        coupons={coupons.map((c) => ({
          ...c,
          expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
        }))}
      />
    </div>
  );
}
