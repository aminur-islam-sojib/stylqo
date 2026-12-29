import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  PrismaClient,
  ProductStatus,
  UserRole,
} from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function main() {
  // 1. Store settings (single row)
  await prisma.storeSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      storeName: "STYLQO",
      tagline: "Everyday refined essentials",
      supportPhone: "01700000000",
      whatsappNumber: "8801700000000",
      supportEmail: "support@stylqo.com",
      announcementBar: "Cash on Delivery available nationwide",
      freeShippingMin: 3000,
    },
  });

  // 2. Admin user (SEED_ADMIN_PASSWORD is required in production)
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@stylqo.com";
  const envAdminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
  if (!envAdminPassword && process.env.NODE_ENV === "production") {
    throw new Error(
      "SEED_ADMIN_PASSWORD must be set when running seed in production",
    );
  }
  const adminPassword = envAdminPassword || "ChangeMe123!";
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: "STYLQO Admin",
      email: adminEmail,
      phone: "01700000001",
      passwordHash,
      role: UserRole.ADMIN,
    },
  });

  // 3. Shipping zones (BD COD defaults)
  const zones = [
    { name: "Inside Dhaka", fee: 70, estimatedDays: "1-2 days", sortOrder: 1 },
    {
      name: "Dhaka Sub-urban",
      fee: 100,
      estimatedDays: "2-3 days",
      sortOrder: 2,
    },
    {
      name: "Outside Dhaka",
      fee: 130,
      estimatedDays: "3-5 days",
      sortOrder: 3,
    },
  ];

  for (const zone of zones) {
    await prisma.shippingZone.upsert({
      where: { name: zone.name },
      update: {},
      create: zone,
    });
  }

  // 4. Categories (parent + child)
  const men = await prisma.category.upsert({
    where: { slug: "men" },
    update: {},
    create: { name: "Men", slug: "men", sortOrder: 1 },
  });

  const women = await prisma.category.upsert({
    where: { slug: "women" },
    update: {},
    create: { name: "Women", slug: "women", sortOrder: 2 },
  });

  const tshirts = await prisma.category.upsert({
    where: { slug: "t-shirts" },
    update: {},
    create: {
      name: "T-Shirts",
      slug: "t-shirts",
      parentId: men.id,
      sortOrder: 1,
    },
  });

  const shirts = await prisma.category.upsert({
    where: { slug: "shirts" },
    update: {},
    create: { name: "Shirts", slug: "shirts", parentId: men.id, sortOrder: 2 },
  });

  const kurtis = await prisma.category.upsert({
    where: { slug: "kurtis" },
    update: {},
    create: {
      name: "Kurtis",
      slug: "kurtis",
      parentId: women.id,
      sortOrder: 1,
    },
  });

  // 5. Collections (many-to-many with products)
  const newArrivals = await prisma.collection.upsert({
    where: { slug: "new-arrivals" },
    update: {},
    create: {
      name: "New Arrivals",
      slug: "new-arrivals",
      isFeatured: true,
      sortOrder: 1,
    },
  });

  const bestSellers = await prisma.collection.upsert({
    where: { slug: "best-sellers" },
    update: {},
    create: {
      name: "Best Sellers",
      slug: "best-sellers",
      isFeatured: true,
      sortOrder: 2,
    },
  });

  const summerDrop = await prisma.collection.upsert({
    where: { slug: "summer-drop" },
    update: {},
    create: {
      name: "Summer Drop",
      slug: "summer-drop",
      isFeatured: true,
      sortOrder: 3,
    },
  });

  // 6. Sample clothing products with variants + collection links
  const products = [
    {
      name: "Heavyweight Boxy Tee — Espresso",
      slug: "heavyweight-boxy-tee-espresso",
      shortDesc: "220 GSM combed cotton with dropped shoulders.",
      fabric: "100% Combed Cotton, 220 GSM",
      careNotes: "Machine wash cold inside out. Do not tumble dry.",
      fitType: "Relaxed Fit",
      basePrice: 890,
      compareAtPrice: 1150,
      categoryId: tshirts.id,
      isFeatured: true,
      collectionIds: [newArrivals.id, bestSellers.id, summerDrop.id],
      sizeChart: {
        unit: "inch",
        rows: [
          { size: "M", chest: "42", length: "28" },
          { size: "L", chest: "44", length: "29" },
          { size: "XL", chest: "46", length: "30" },
        ],
      },
      variants: [
        {
          sku: "STQ-TEE-ESP-M",
          size: "M",
          color: "Espresso",
          colorHex: "#2E160A",
          stockQty: 20,
        },
        {
          sku: "STQ-TEE-ESP-L",
          size: "L",
          color: "Espresso",
          colorHex: "#2E160A",
          stockQty: 25,
        },
        {
          sku: "STQ-TEE-ESP-XL",
          size: "XL",
          color: "Espresso",
          colorHex: "#2E160A",
          stockQty: 15,
        },
      ],
    },
    {
      name: "Linen Blend Resort Shirt — Ivory",
      slug: "linen-blend-resort-shirt-ivory",
      shortDesc: "Breathable woven shirt built for humid Dhaka days.",
      fabric: "55% Linen, 45% Cotton",
      careNotes: "Gentle cold wash. Steam or low iron.",
      fitType: "Regular Fit",
      basePrice: 1650,
      compareAtPrice: 1950,
      categoryId: shirts.id,
      isFeatured: true,
      collectionIds: [newArrivals.id, summerDrop.id],
      variants: [
        {
          sku: "STQ-SHRT-IVR-M",
          size: "M",
          color: "Ivory",
          colorHex: "#F5EFE0",
          stockQty: 12,
        },
        {
          sku: "STQ-SHRT-IVR-L",
          size: "L",
          color: "Ivory",
          colorHex: "#F5EFE0",
          stockQty: 18,
        },
        {
          sku: "STQ-SHRT-SND-M",
          size: "M",
          color: "Sand",
          colorHex: "#D6C6A8",
          stockQty: 10,
        },
      ],
    },
    {
      name: "Minimalist Cotton Kurti — Warm Taupe",
      slug: "minimalist-cotton-kurti-warm-taupe",
      shortDesc: "Soft straight-cut kurti with tonal stitch detailing.",
      fabric: "100% Voile Cotton",
      careNotes: "Hand wash cold separately.",
      fitType: "Straight Fit",
      basePrice: 1850,
      compareAtPrice: null,
      categoryId: kurtis.id,
      isFeatured: true,
      collectionIds: [newArrivals.id, bestSellers.id],
      variants: [
        {
          sku: "STQ-KRT-TUP-S",
          size: "S",
          color: "Warm Taupe",
          colorHex: "#9A8472",
          stockQty: 10,
        },
        {
          sku: "STQ-KRT-TUP-M",
          size: "M",
          color: "Warm Taupe",
          colorHex: "#9A8472",
          stockQty: 15,
        },
        {
          sku: "STQ-KRT-TUP-L",
          size: "L",
          color: "Warm Taupe",
          colorHex: "#9A8472",
          stockQty: 12,
        },
      ],
    },
  ];

  for (const item of products) {
    const { collectionIds, variants, ...productData } = item;

    const product = await prisma.product.upsert({
      where: { slug: productData.slug },
      update: {},
      create: {
        ...productData,
        status: ProductStatus.ACTIVE,
      },
    });

    for (const variant of variants) {
      await prisma.productVariant.upsert({
        where: { sku: variant.sku },
        update: {},
        create: { ...variant, productId: product.id },
      });
    }

    for (const collectionId of collectionIds) {
      await prisma.productCollection.upsert({
        where: {
          productId_collectionId: { productId: product.id, collectionId },
        },
        update: {},
        create: { productId: product.id, collectionId },
      });
    }
  }

  console.log("Seed completed successfully.");
  console.log(`Admin login: ${adminEmail} / ${adminPassword}`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
