import { prisma } from "@/server/db/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AdminOverviewPage() {
  const [totalProducts, totalOrders, pendingCodOrders, lowStockVariants] =
    await Promise.all([
      prisma.product.count({ where: { status: "ACTIVE" } }),
      prisma.order.count(),
      prisma.order.count({ where: { orderStatus: "PENDING_CONFIRMATION" } }),
      prisma.productVariant.count({
        where: { isActive: true, stockQty: { lte: 5 } },
      }),
    ]);

  const stats = [
    { label: "Active Products", value: totalProducts },
    { label: "Total Orders", value: totalOrders },
    { label: "Pending Confirmation", value: pendingCodOrders },
    { label: "Low Stock Variants (≤ 5)", value: lowStockVariants },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-espresso">
          Overview
        </h1>
        <p className="text-sm text-taupe">
          Live snapshot of your STYLQO catalog and Cash on Delivery queue.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-taupe">
                {stat.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tabular-nums text-espresso">
                {stat.value}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
