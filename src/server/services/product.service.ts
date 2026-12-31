import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/server/db/prisma";
import type { Prisma } from "@/generated/prisma/client";
import type {
  PaginatedProductsDTO,
  ProductCardDTO,
  ProductDetailDTO,
  ProductFilterInput,
  SizeChartData,
} from "@/types/catalog";

const DEFAULT_STORE_PAGE_SIZE = 12;

function toProductCardDTO(product: {
  id: string;
  name: string;
  slug: string;
  basePrice: number;
  compareAtPrice: number | null;
  category: { name: string } | null;
  images: { objectKey: string; isPrimary: boolean; sortOrder: number }[];
  variants: {
    size: string;
    color: string;
    colorHex: string | null;
    stockQty: number;
  }[];
}): ProductCardDTO {
  const sortedImages = [...product.images].sort((a, b) => {
    if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
    return a.sortOrder - b.sortOrder;
  });

  const swatchMap = new Map<string, string | null>();
  const sizeSet = new Set<string>();
  let totalStock = 0;

  for (const v of product.variants) {
    if (!swatchMap.has(v.color)) {
      swatchMap.set(v.color, v.colorHex);
    }
    sizeSet.add(v.size);
    totalStock += v.stockQty;
  }

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    basePrice: product.basePrice,
    compareAtPrice: product.compareAtPrice,
    primaryImageKey: sortedImages[0]?.objectKey ?? null,
    secondaryImageKey: sortedImages[1]?.objectKey ?? null,
    swatches: Array.from(swatchMap.entries()).map(([color, colorHex]) => ({
      color,
      colorHex,
    })),
    sizes: Array.from(sizeSet),
    totalStock,
    categoryName: product.category?.name ?? null,
  };
}

const cardInclude = {
  category: { select: { name: true } },
  images: {
    orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }],
    take: 2,
    select: { objectKey: true, isPrimary: true, sortOrder: true },
  },
  variants: {
    where: { isActive: true },
    select: { size: true, color: true, colorHex: true, stockQty: true },
  },
};

export async function getActiveCategories() {
  "use cache";
  cacheTag("categories");
  cacheLife("hours");

  return prisma.category.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      imageKey: true,
      parentId: true,
    },
  });
}

export async function getFeaturedCollections() {
  "use cache";
  cacheTag("collections");
  cacheLife("hours");

  return prisma.collection.findMany({
    where: { isActive: true, isFeatured: true },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      bannerKey: true,
    },
  });
}

export async function getCollectionProducts(
  collectionSlug: string,
  limit = 4,
): Promise<ProductCardDTO[]> {
  "use cache";
  cacheTag("products", "collections", `collection-${collectionSlug}`);
  cacheLife("minutes");

  const rows = await prisma.productCollection.findMany({
    where: {
      collection: { slug: collectionSlug, isActive: true },
      product: { status: "ACTIVE" },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    take: limit,
    select: {
      product: {
        include: cardInclude,
      },
    },
  });

  return rows.map((row) => toProductCardDTO(row.product));
}

export async function getProductsForGrid(
  filters: ProductFilterInput = {},
): Promise<PaginatedProductsDTO> {
  "use cache";
  cacheTag("products");
  cacheLife("minutes");

  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(
    48,
    Math.max(1, filters.pageSize ?? DEFAULT_STORE_PAGE_SIZE),
  );
  const skip = (page - 1) * pageSize;

  const where: Prisma.ProductWhereInput = {
    status: "ACTIVE",
  };

  if (filters.q?.trim()) {
    const query = filters.q.trim();
    where.OR = [
      { name: { contains: query, mode: "insensitive" } },
      { shortDesc: { contains: query, mode: "insensitive" } },
      { fabric: { contains: query, mode: "insensitive" } },
    ];
  }

  if (filters.categorySlug) {
    // Include products inside the category OR its direct subcategories
    where.category = {
      isActive: true,
      OR: [
        { slug: filters.categorySlug },
        { parent: { slug: filters.categorySlug, isActive: true } },
      ],
    };
  }

  if (filters.collectionSlug) {
    where.collections = {
      some: {
        collection: { slug: filters.collectionSlug, isActive: true },
      },
    };
  }

  if (filters.size || filters.color) {
    where.variants = {
      some: {
        isActive: true,
        ...(filters.size
          ? { size: { equals: filters.size, mode: "insensitive" } }
          : {}),
        ...(filters.color
          ? { color: { equals: filters.color, mode: "insensitive" } }
          : {}),
      },
    };
  }

  let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: "desc" };
  if (filters.sort === "price_asc") {
    orderBy = { basePrice: "asc" };
  } else if (filters.sort === "price_desc") {
    orderBy = { basePrice: "desc" };
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip,
      take: pageSize,
      include: cardInclude,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    items: products.map(toProductCardDTO),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getAvailableFilterOptions() {
  "use cache";
  cacheTag("products");
  cacheLife("hours");

  const variants = await prisma.productVariant.findMany({
    where: {
      isActive: true,
      product: { status: "ACTIVE" },
    },
    select: { size: true, color: true, colorHex: true },
    distinct: ["size", "color"],
  });

  const sizes = Array.from(new Set(variants.map((v) => v.size)));
  const colorMap = new Map<string, string | null>();
  for (const v of variants) {
    if (!colorMap.has(v.color)) {
      colorMap.set(v.color, v.colorHex);
    }
  }

  return {
    sizes,
    colors: Array.from(colorMap.entries()).map(([name, hex]) => ({
      name,
      hex,
    })),
  };
}

export async function getProductBySlug(
  slug: string,
): Promise<ProductDetailDTO | null> {
  "use cache";
  cacheTag("products", `product-${slug}`);
  cacheLife("minutes");

  const product = await prisma.product.findFirst({
    where: { slug, status: "ACTIVE" },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      collections: {
        where: { collection: { isActive: true } },
        select: {
          collection: { select: { id: true, name: true, slug: true } },
        },
      },
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        select: {
          id: true,
          objectKey: true,
          altText: true,
          colorTag: true,
          isPrimary: true,
        },
      },
      variants: {
        where: { isActive: true },
        orderBy: [{ color: "asc" }, { size: "asc" }],
        select: {
          id: true,
          sku: true,
          size: true,
          color: true,
          colorHex: true,
          priceOverride: true,
          stockQty: true,
        },
      },
    },
  });

  if (!product) return null;

  const sizeChart =
    product.sizeChart &&
    typeof product.sizeChart === "object" &&
    !Array.isArray(product.sizeChart) &&
    "rows" in product.sizeChart
      ? (product.sizeChart as unknown as SizeChartData)
      : null;

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    shortDesc: product.shortDesc,
    description: product.description,
    fabric: product.fabric,
    careNotes: product.careNotes,
    fitType: product.fitType,
    basePrice: product.basePrice,
    compareAtPrice: product.compareAtPrice,
    sizeChart,
    seoTitle: product.seoTitle,
    seoDescription: product.seoDescription,
    category: product.category,
    collections: product.collections.map((c) => c.collection),
    images: product.images,
    variants: product.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      size: v.size,
      color: v.color,
      colorHex: v.colorHex,
      price: v.priceOverride ?? product.basePrice,
      stockQty: v.stockQty,
    })),
  };
}

export async function getRelatedProducts(params: {
  productId: string;
  categoryId: string | null;
  collectionIds?: string[];
  limit?: number;
}): Promise<ProductCardDTO[]> {
  "use cache";
  cacheTag("products");
  cacheLife("minutes");

  const limit = params.limit ?? 4;
  const excludeIds = new Set<string>([params.productId]);
  const results: ProductCardDTO[] = [];

  if (params.categoryId) {
    const sameCategory = await prisma.product.findMany({
      where: {
        status: "ACTIVE",
        id: { notIn: Array.from(excludeIds) },
        categoryId: params.categoryId,
      },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: cardInclude,
    });
    for (const p of sameCategory) {
      excludeIds.add(p.id);
      results.push(toProductCardDTO(p));
    }
  }

  if (results.length < limit && params.collectionIds && params.collectionIds.length > 0) {
    const sameCollection = await prisma.product.findMany({
      where: {
        status: "ACTIVE",
        id: { notIn: Array.from(excludeIds) },
        collections: {
          some: { collectionId: { in: params.collectionIds } },
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit - results.length,
      include: cardInclude,
    });
    for (const p of sameCollection) {
      excludeIds.add(p.id);
      results.push(toProductCardDTO(p));
    }
  }

  if (results.length < limit) {
    const fallback = await prisma.product.findMany({
      where: {
        status: "ACTIVE",
        id: { notIn: Array.from(excludeIds) },
      },
      orderBy: { createdAt: "desc" },
      take: limit - results.length,
      include: cardInclude,
    });
    results.push(...fallback.map(toProductCardDTO));
  }

  return results;
}
