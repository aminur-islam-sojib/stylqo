import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/server/db/prisma";
import { requireStaff } from "@/server/auth/guards";
import { ProductForm } from "@/components/admin/Product/product-form";

export const instant = false;

export default async function NewProductPage() {
  await requireStaff();

  const [categories, collections] = await Promise.all([
    prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.collection.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1.5 text-xs text-taupe hover:text-espresso"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Products
        </Link>
        <h1 className="mt-1 font-sans text-3xl font-semibold text-espresso">
          Add Product
        </h1>
      </div>

      <ProductForm categories={categories} collections={collections} />
    </div>
  );
}
