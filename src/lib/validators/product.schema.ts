import { z } from "zod";

export const variantInputSchema = z.object({
  id: z.string().optional(),
  sku: z.string().trim().min(2, "SKU is required").max(60),
  size: z.string().trim().min(1, "Size is required").max(20),
  color: z.string().trim().min(1, "Color is required").max(40),
  colorHex: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Use hex like #2E160A")
    .optional()
    .or(z.literal("")),
  priceOverride: z.number().int().min(1).nullable().optional(),
  stockQty: z.number().int().min(0),
  expectedStockQty: z.number().int().min(0).optional(),
});

export const PRODUCT_IMAGE_KEY_PATTERN =
  /^products\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(?:jpg|png|webp)$/i;

export const imageInputSchema = z.object({
  objectKey: z
    .string()
    .regex(PRODUCT_IMAGE_KEY_PATTERN, "Invalid product image key"),
  altText: z.string().trim().max(150).optional(),
  colorTag: z.string().trim().max(40).optional(),
  isPrimary: z.boolean(),
});

export const productSaveSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Product name is required").max(160),
  slug: z.string().trim().min(2, "Slug is required").max(180),
  shortDesc: z.string().trim().max(260).optional(),
  description: z.string().trim().max(4000).optional(),
  fabric: z.string().trim().max(160).optional(),
  fitType: z.string().trim().max(80).optional(),
  careNotes: z.string().trim().max(300).optional(),
  basePrice: z.number().int().min(1, "Price must be at least ৳1"),
  compareAtPrice: z.number().int().min(1).nullable().optional(),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
  isFeatured: z.boolean(),
  categoryId: z.string().nullable().optional(),
  collectionIds: z.array(z.string()),
  variants: z.array(variantInputSchema).min(1, "Add at least one variant"),
  images: z.array(imageInputSchema),
});

export type ProductSaveInput = z.infer<typeof productSaveSchema>;
