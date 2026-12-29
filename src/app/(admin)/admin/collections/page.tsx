import { CollectionsManager } from "@/components/admin/Collections/collections-manager";
import { requireStaff } from "@/server/auth/guards";
import { prisma } from "@/server/db/prisma";

export const instant = false;

export default async function AdminCollectionsPage() {
  await requireStaff();

  const collections = await prisma.collection.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-sans text-3xl font-semibold text-espresso">
          Collections
        </h1>
        <p className="text-sm text-taupe">
          Group products into seasonal drops, best sellers, and featured strips.
        </p>
      </div>
      <CollectionsManager collections={collections} />
    </div>
  );
}
