import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/server/db/prisma";
import { requireStaff } from "@/server/auth/guards";
import { ProductForm } from "@/components/admin/Product/product-form";

export const instant = false;

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireStaff();

  const { id } = await params;

  const [product, categories, collections] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: {
        collections: { select: { collectionId: true } },
        variants: {
          where: { isActive: true },
          orderBy: [{ color: "asc" }, { size: "asc" }],
        },
        images: { orderBy: { sortOrder: "asc" } },
      },
    }),
    prisma.category.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.collection.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  if (!product) notFound();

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
          Edit Product
        </h1>
      </div>

      <ProductForm
        categories={categories}
        collections={collections}
        initialData={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          shortDesc: product.shortDesc ?? "",
          description: product.description ?? "",
          fabric: product.fabric ?? "",
          fitType: product.fitType ?? "",
          careNotes: product.careNotes ?? "",
          basePrice: product.basePrice,
          compareAtPrice: product.compareAtPrice,
          status: product.status,
          isFeatured: product.isFeatured,
          categoryId: product.categoryId ?? "",
          collectionIds: product.collections.map((c) => c.collectionId),
          variants: product.variants.map((v) => ({
            id: v.id,
            sku: v.sku,
            size: v.size,
            color: v.color,
            colorHex: v.colorHex ?? "#2E160A",
            priceOverride: v.priceOverride ? String(v.priceOverride) : "",
            stockQty: String(v.stockQty),
          })),
          images: product.images.map((img) => ({
            objectKey: img.objectKey,
            altText: img.altText ?? "",
            colorTag: img.colorTag ?? "",
            isPrimary: img.isPrimary,
          })),
        }}
      />
    </div>
  );
}
