import { CollectionsManager } from "@/components/admin/Collections/collections-manager";
import { prisma } from "@/server/db/prisma";

export default async function AdminCollectionsPage() {
  const collections = await prisma.collection.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-espresso">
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
