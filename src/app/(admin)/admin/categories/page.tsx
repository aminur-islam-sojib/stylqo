import { CategoriesManager } from "@/components/admin/Categories/categories-manager";
import { requireStaff } from "@/server/auth/guards";
import { prisma } from "@/server/db/prisma";

export const instant = false;

export default async function AdminCategoriesPage() {
  await requireStaff();

  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-sans text-3xl font-semibold text-espresso">
          Categories
        </h1>
        <p className="text-sm text-taupe">
          Organize your storefront navigation and subcategories.
        </p>
      </div>
      <CategoriesManager categories={categories} />
    </div>
  );
}
