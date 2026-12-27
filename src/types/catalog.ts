export interface ProductCardSwatch {
  color: string;
  colorHex: string | null;
}

export interface ProductCardDTO {
  id: string;
  name: string;
  slug: string;
  basePrice: number;
  compareAtPrice: number | null;
  primaryImageKey: string | null;
  secondaryImageKey: string | null;
  swatches: ProductCardSwatch[];
  sizes: string[];
  totalStock: number;
  categoryName: string | null;
}

export interface SizeChartRow {
  size: string;
  [measurement: string]: string;
}

export interface SizeChartData {
  unit: string;
  rows: SizeChartRow[];
}

export interface ProductDetailDTO {
  id: string;
  name: string;
  slug: string;
  shortDesc: string | null;
  description: string | null;
  fabric: string | null;
  careNotes: string | null;
  fitType: string | null;
  basePrice: number;
  compareAtPrice: number | null;
  sizeChart: SizeChartData | null;
  seoTitle: string | null;
  seoDescription: string | null;
  category: {
    id: string;
    name: string;
    slug: string;
  } | null;
  collections: {
    id: string;
    name: string;
    slug: string;
  }[];
  images: {
    id: string;
    objectKey: string;
    altText: string | null;
    colorTag: string | null;
    isPrimary: boolean;
  }[];
  variants: {
    id: string;
    sku: string;
    size: string;
    color: string;
    colorHex: string | null;
    price: number; // Resolved: priceOverride ?? basePrice
    stockQty: number;
  }[];
}

export type ProductSortOption = "newest" | "price_asc" | "price_desc";

export interface ProductFilterInput {
  q?: string;
  categorySlug?: string;
  collectionSlug?: string;
  size?: string;
  color?: string;
  sort?: ProductSortOption;
  page?: number;
  pageSize?: number;
}

export interface PaginatedProductsDTO {
  items: ProductCardDTO[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
