import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  DiscountType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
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

function daysAgo(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_SEED !== "true") {
    throw new Error(
      "Refusing to run demo seed in production. Set ALLOW_DEMO_SEED=true if you really intend to.",
    );
  }

  console.log("Seeding STYLQO demo data...");

  // 1. Ensure Shipping Zones exist
  const zoneDefs = [
    { name: "Inside Dhaka", fee: 70, estimatedDays: "1-2 days", sortOrder: 1 },
    { name: "Dhaka Sub-urban", fee: 100, estimatedDays: "2-3 days", sortOrder: 2 },
    { name: "Outside Dhaka", fee: 130, estimatedDays: "3-5 days", sortOrder: 3 },
  ];
  const zones: Record<string, { id: string; name: string; fee: number }> = {};
  for (const z of zoneDefs) {
    const saved = await prisma.shippingZone.upsert({
      where: { name: z.name },
      update: {},
      create: z,
    });
    zones[saved.name] = saved;
  }

  // 2. Ensure Categories exist (parents + children)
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

  const catDefs = [
    { name: "T-Shirts", slug: "t-shirts", parentId: men.id, sortOrder: 1 },
    { name: "Shirts", slug: "shirts", parentId: men.id, sortOrder: 2 },
    { name: "Polos", slug: "polos", parentId: men.id, sortOrder: 3 },
    { name: "Pants", slug: "pants", parentId: men.id, sortOrder: 4 },
    { name: "Kurtis", slug: "kurtis", parentId: women.id, sortOrder: 1 },
    { name: "Co-ords", slug: "co-ords", parentId: women.id, sortOrder: 2 },
  ];
  const cats: Record<string, string> = {};
  for (const c of catDefs) {
    const saved = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: c,
    });
    cats[c.slug] = saved.id;
  }

  // 3. Ensure Collections exist
  const colDefs = [
    { name: "New Arrivals", slug: "new-arrivals", isFeatured: true, sortOrder: 1 },
    { name: "Best Sellers", slug: "best-sellers", isFeatured: true, sortOrder: 2 },
    { name: "Summer Drop", slug: "summer-drop", isFeatured: true, sortOrder: 3 },
    { name: "Eid Essentials", slug: "eid-essentials", isFeatured: true, sortOrder: 4 },
  ];
  const cols: Record<string, string> = {};
  for (const c of colDefs) {
    const saved = await prisma.collection.upsert({
      where: { slug: c.slug },
      update: {},
      create: c,
    });
    cols[c.slug] = saved.id;
  }

  // 4. Demo Products (with variants, stock levels including low-stock, and 1 DRAFT)
  const productDefs = [
    {
      name: "Pima Cotton Drop-Shoulder Tee — Olive",
      slug: "pima-cotton-drop-shoulder-tee-olive",
      shortDesc: "Silky 200 GSM Pima cotton tee with relaxed boxy drape.",
      description: "Cut for everyday comfort in humid weather with a structured ribbed collar that keeps its shape wash after wash.",
      fabric: "100% Pima Cotton, 200 GSM",
      careNotes: "Machine wash cold inside out.",
      fitType: "Oversized",
      basePrice: 950,
      compareAtPrice: 1200,
      status: ProductStatus.ACTIVE,
      isFeatured: true,
      categorySlug: "t-shirts",
      collectionSlugs: ["new-arrivals", "summer-drop"],
      variants: [
        { sku: "STQ-TEE-OLV-M", size: "M", color: "Olive", colorHex: "#556B2F", stockQty: 18 },
        { sku: "STQ-TEE-OLV-L", size: "L", color: "Olive", colorHex: "#556B2F", stockQty: 22 },
        { sku: "STQ-TEE-OLV-XL", size: "XL", color: "Olive", colorHex: "#556B2F", stockQty: 3 },
      ],
    },
    {
      name: "Classic Crewneck Tee — Chalk White",
      slug: "classic-crewneck-tee-chalk-white",
      shortDesc: "Clean everyday essential tee in heavyweight jersey.",
      fabric: "100% Combed Cotton, 210 GSM",
      careNotes: "Wash with like colors.",
      fitType: "Regular Fit",
      basePrice: 690,
      compareAtPrice: null,
      status: ProductStatus.ACTIVE,
      isFeatured: false,
      categorySlug: "t-shirts",
      collectionSlugs: ["best-sellers"],
      variants: [
        { sku: "STQ-TEE-WHT-M", size: "M", color: "Chalk White", colorHex: "#F4F2EE", stockQty: 30 },
        { sku: "STQ-TEE-WHT-L", size: "L", color: "Chalk White", colorHex: "#F4F2EE", stockQty: 28 },
        { sku: "STQ-TEE-WHT-XL", size: "XL", color: "Chalk White", colorHex: "#F4F2EE", stockQty: 14 },
      ],
    },
    {
      name: "Oxford Button-Down Shirt — Sky Mist",
      slug: "oxford-button-down-shirt-sky-mist",
      shortDesc: "Smart-casual woven Oxford built for office to evening.",
      fabric: "100% Cotton Oxford",
      careNotes: "Warm iron on reverse.",
      fitType: "Tailored Fit",
      basePrice: 1750,
      compareAtPrice: 2100,
      status: ProductStatus.ACTIVE,
      isFeatured: true,
      categorySlug: "shirts",
      collectionSlugs: ["best-sellers", "eid-essentials"],
      variants: [
        { sku: "STQ-SHRT-SKY-M", size: "M", color: "Sky Mist", colorHex: "#B8CEE0", stockQty: 14 },
        { sku: "STQ-SHRT-SKY-L", size: "L", color: "Sky Mist", colorHex: "#B8CEE0", stockQty: 10 },
        { sku: "STQ-SHRT-SKY-XL", size: "XL", color: "Sky Mist", colorHex: "#B8CEE0", stockQty: 4 },
      ],
    },
    {
      name: "Textured Cuban Collar Shirt — Charcoal",
      slug: "textured-cuban-collar-shirt-charcoal",
      shortDesc: "Open-collar half-sleeve shirt with subtle slub texture.",
      fabric: "60% Cotton, 40% Viscose",
      careNotes: "Cold gentle wash, hang dry.",
      fitType: "Relaxed Fit",
      basePrice: 1490,
      compareAtPrice: 1790,
      status: ProductStatus.ACTIVE,
      isFeatured: true,
      categorySlug: "shirts",
      collectionSlugs: ["new-arrivals", "summer-drop"],
      variants: [
        { sku: "STQ-SHRT-CHR-M", size: "M", color: "Charcoal", colorHex: "#363636", stockQty: 11 },
        { sku: "STQ-SHRT-CHR-L", size: "L", color: "Charcoal", colorHex: "#363636", stockQty: 16 },
      ],
    },
    {
      name: "Knit Pique Polo — Navy",
      slug: "knit-pique-polo-navy",
      shortDesc: "Breathable cotton pique polo with matte tone-on-tone buttons.",
      fabric: "100% Cotton Pique, 220 GSM",
      careNotes: "Do not bleach. Dry flat.",
      fitType: "Regular Fit",
      basePrice: 1190,
      compareAtPrice: 1450,
      status: ProductStatus.ACTIVE,
      isFeatured: true,
      categorySlug: "polos",
      collectionSlugs: ["best-sellers", "summer-drop"],
      variants: [
        { sku: "STQ-POLO-NVY-M", size: "M", color: "Navy", colorHex: "#1E2A44", stockQty: 20 },
        { sku: "STQ-POLO-NVY-L", size: "L", color: "Navy", colorHex: "#1E2A44", stockQty: 18 },
        { sku: "STQ-POLO-NVY-XL", size: "XL", color: "Navy", colorHex: "#1E2A44", stockQty: 2 },
      ],
    },
    {
      name: "Tapered Chino Trousers — Stone",
      slug: "tapered-chino-trousers-stone",
      shortDesc: "Stretch twill chinos with clean ankle taper.",
      fabric: "98% Cotton, 2% Elastane Twill",
      careNotes: "Machine wash cold.",
      fitType: "Slim Tapered",
      basePrice: 2150,
      compareAtPrice: 2500,
      status: ProductStatus.ACTIVE,
      isFeatured: true,
      categorySlug: "pants",
      collectionSlugs: ["best-sellers", "new-arrivals"],
      variants: [
        { sku: "STQ-PNT-STN-30", size: "30", color: "Stone", colorHex: "#C9BFA9", stockQty: 12 },
        { sku: "STQ-PNT-STN-32", size: "32", color: "Stone", colorHex: "#C9BFA9", stockQty: 15 },
        { sku: "STQ-PNT-STN-34", size: "34", color: "Stone", colorHex: "#C9BFA9", stockQty: 8 },
      ],
    },
    {
      name: "Embroidered Lawn Kurti — Sage",
      slug: "embroidered-lawn-kurti-sage",
      shortDesc: "Airy lawn kurti with subtle neckline threadwork.",
      fabric: "100% Soft Lawn Cotton",
      careNotes: "Hand wash cold.",
      fitType: "Straight Fit",
      basePrice: 2290,
      compareAtPrice: 2690,
      status: ProductStatus.ACTIVE,
      isFeatured: true,
      categorySlug: "kurtis",
      collectionSlugs: ["eid-essentials", "new-arrivals"],
      variants: [
        { sku: "STQ-KRT-SAG-S", size: "S", color: "Sage", colorHex: "#8FA38A", stockQty: 9 },
        { sku: "STQ-KRT-SAG-M", size: "M", color: "Sage", colorHex: "#8FA38A", stockQty: 14 },
        { sku: "STQ-KRT-SAG-L", size: "L", color: "Sage", colorHex: "#8FA38A", stockQty: 3 },
      ],
    },
    {
      name: "Relaxed Linen Co-ord Set — Sand",
      slug: "relaxed-linen-co-ord-set-sand",
      shortDesc: "Matching long-line shirt and wide-leg trousers in linen blend.",
      fabric: "55% Linen, 45% Cotton",
      careNotes: "Gentle cold wash. Steam iron.",
      fitType: "Relaxed Fit",
      basePrice: 3450,
      compareAtPrice: 3990,
      status: ProductStatus.ACTIVE,
      isFeatured: true,
      categorySlug: "co-ords",
      collectionSlugs: ["new-arrivals", "eid-essentials", "summer-drop"],
      variants: [
        { sku: "STQ-CRD-SND-S", size: "S", color: "Sand", colorHex: "#D6C6A8", stockQty: 7 },
        { sku: "STQ-CRD-SND-M", size: "M", color: "Sand", colorHex: "#D6C6A8", stockQty: 10 },
        { sku: "STQ-CRD-SND-L", size: "L", color: "Sand", colorHex: "#D6C6A8", stockQty: 5 },
      ],
    },
    {
      name: "Winter Heavy Hoodie — Espresso (Draft)",
      slug: "winter-heavy-hoodie-espresso-draft",
      shortDesc: "Upcoming 360 GSM brushed fleece hoodie (draft for admin preview).",
      fabric: "80% Cotton, 20% Polyester Fleece, 360 GSM",
      careNotes: "Wash inside out cold.",
      fitType: "Oversized",
      basePrice: 2490,
      compareAtPrice: null,
      status: ProductStatus.DRAFT,
      isFeatured: false,
      categorySlug: "t-shirts",
      collectionSlugs: ["new-arrivals"],
      variants: [
        { sku: "STQ-HOD-ESP-M", size: "M", color: "Espresso", colorHex: "#2E160A", stockQty: 0 },
        { sku: "STQ-HOD-ESP-L", size: "L", color: "Espresso", colorHex: "#2E160A", stockQty: 0 },
      ],
    },
  ];

  const variantBySku = new Map<
    string,
    { id: string; sku: string; size: string; color: string; productName: string; price: number }
  >();

  for (const item of productDefs) {
    const { categorySlug, collectionSlugs, variants, ...data } = item;
    const product = await prisma.product.upsert({
      where: { slug: data.slug },
      update: {},
      create: {
        ...data,
        categoryId: cats[categorySlug],
      },
    });

    for (const v of variants) {
      const savedV = await prisma.productVariant.upsert({
        where: { sku: v.sku },
        update: {},
        create: { ...v, productId: product.id },
      });
      variantBySku.set(savedV.sku, {
        id: savedV.id,
        sku: savedV.sku,
        size: savedV.size,
        color: savedV.color,
        productName: product.name,
        price: savedV.priceOverride ?? product.basePrice,
      });
    }

    for (const cSlug of collectionSlugs) {
      const collectionId = cols[cSlug];
      if (!collectionId) continue;
      await prisma.productCollection.upsert({
        where: { productId_collectionId: { productId: product.id, collectionId } },
        update: {},
        create: { productId: product.id, collectionId },
      });
    }
  }

  // 5. Demo Coupons (active %, active fixed, expired, usage-limit reached)
  const couponDefs = [
    {
      code: "WELCOME10",
      discountType: DiscountType.PERCENTAGE,
      discountValue: 10,
      minOrderAmount: 1000,
      maxDiscount: 500,
      usageLimit: 100,
      usedCount: 2,
      startsAt: daysAgo(30),
      expiresAt: daysAgo(-60),
      isActive: true,
    },
    {
      code: "FLAT200",
      discountType: DiscountType.FIXED,
      discountValue: 200,
      minOrderAmount: 1500,
      maxDiscount: null,
      usageLimit: 50,
      usedCount: 1,
      startsAt: daysAgo(15),
      expiresAt: daysAgo(-45),
      isActive: true,
    },
    {
      code: "OLDEXPIRED",
      discountType: DiscountType.PERCENTAGE,
      discountValue: 15,
      minOrderAmount: 800,
      maxDiscount: 400,
      usageLimit: 50,
      usedCount: 4,
      startsAt: daysAgo(90),
      expiresAt: daysAgo(10),
      isActive: true,
    },
    {
      code: "MAXEDOUT",
      discountType: DiscountType.PERCENTAGE,
      discountValue: 20,
      minOrderAmount: 1000,
      maxDiscount: 600,
      usageLimit: 5,
      usedCount: 5,
      startsAt: daysAgo(30),
      expiresAt: daysAgo(-30),
      isActive: true,
    },
  ];
  const coupons: Record<string, string> = {};
  for (const c of couponDefs) {
    const saved = await prisma.coupon.upsert({
      where: { code: c.code },
      update: {},
      create: c,
    });
    coupons[c.code] = saved.id;
  }

  // 6. Demo Customers (password: SEED_DEMO_PASSWORD or "Demo@1234")
  const demoPassword = process.env.SEED_DEMO_PASSWORD?.trim() || "Demo@1234";
  const demoHash = await bcrypt.hash(demoPassword, 10);

  const customerDefs = [
    { name: "Rafiq Hasan", email: "rafiq.demo@stylqo.local", phone: "01711000101" },
    { name: "Nusrat Jahan", email: "nusrat.demo@stylqo.local", phone: "01811000102" },
    { name: "Tanvir Ahmed", email: "tanvir.demo@stylqo.local", phone: "01911000103" },
    { name: "Farhana Akter", email: "farhana.demo@stylqo.local", phone: "01611000104" },
  ];
  const customers: Record<string, { id: string; name: string; phone: string; email: string }> = {};
  for (const u of customerDefs) {
    const saved = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        name: u.name,
        email: u.email,
        phone: u.phone,
        passwordHash: demoHash,
        role: UserRole.CUSTOMER,
      },
    });
    customers[u.email] = {
      id: saved.id,
      name: saved.name,
      phone: saved.phone ?? u.phone,
      email: saved.email,
    };
  }

  // 7. Demo Orders across ALL 7 statuses (spread over last 14 days)
  const orderDefs: Array<{
    orderNo: string;
    daysAgo: number;
    customerEmail: string | null;
    customerName: string;
    phone: string;
    district: string;
    area: string;
    address: string;
    zoneName: string;
    couponCode?: string;
    discountTotal?: number;
    orderStatus: OrderStatus;
    paymentStatus: PaymentStatus;
    courierName?: string;
    courierTrackingId?: string;
    adminNote?: string;
    items: Array<{ sku: string; qty: number }>;
  }> = [
    {
      orderNo: "STQ-DEMO-1001",
      daysAgo: 0,
      customerEmail: "rafiq.demo@stylqo.local",
      customerName: "Rafiq Hasan",
      phone: "01711000101",
      district: "Dhaka",
      area: "Bashundhara R/A",
      address: "House 14, Road 6, Block D, Bashundhara R/A",
      zoneName: "Inside Dhaka",
      couponCode: "WELCOME10",
      discountTotal: 270,
      orderStatus: OrderStatus.PENDING_CONFIRMATION,
      paymentStatus: PaymentStatus.UNPAID,
      items: [
        { sku: "STQ-TEE-OLV-L", qty: 1 },
        { sku: "STQ-SHRT-SKY-L", qty: 1 },
      ],
    },
    {
      orderNo: "STQ-DEMO-1002",
      daysAgo: 1,
      customerEmail: null,
      customerName: "Mehedi Karim",
      phone: "01722000202",
      district: "Dhaka",
      area: "Dhanmondi",
      address: "Flat 4B, House 22, Road 10A, Dhanmondi",
      zoneName: "Inside Dhaka",
      orderStatus: OrderStatus.PENDING_CONFIRMATION,
      paymentStatus: PaymentStatus.UNPAID,
      items: [{ sku: "STQ-POLO-NVY-M", qty: 2 }],
    },
    {
      orderNo: "STQ-DEMO-1003",
      daysAgo: 2,
      customerEmail: "nusrat.demo@stylqo.local",
      customerName: "Nusrat Jahan",
      phone: "01811000102",
      district: "Dhaka",
      area: "Uttara",
      address: "Sector 11, Road 14, House 8",
      zoneName: "Inside Dhaka",
      couponCode: "FLAT200",
      discountTotal: 200,
      orderStatus: OrderStatus.CONFIRMED,
      paymentStatus: PaymentStatus.UNPAID,
      adminNote: "Confirmed by phone call, deliver after 5 PM.",
      items: [{ sku: "STQ-CRD-SND-M", qty: 1 }],
    },
    {
      orderNo: "STQ-DEMO-1004",
      daysAgo: 3,
      customerEmail: "tanvir.demo@stylqo.local",
      customerName: "Tanvir Ahmed",
      phone: "01911000103",
      district: "Gazipur",
      area: "Tongi",
      address: "College Gate, Station Road, Building 3",
      zoneName: "Dhaka Sub-urban",
      orderStatus: OrderStatus.PACKED,
      paymentStatus: PaymentStatus.UNPAID,
      items: [
        { sku: "STQ-PNT-STN-32", qty: 1 },
        { sku: "STQ-TEE-WHT-L", qty: 1 },
      ],
    },
    {
      orderNo: "STQ-DEMO-1005",
      daysAgo: 4,
      customerEmail: "farhana.demo@stylqo.local",
      customerName: "Farhana Akter",
      phone: "01611000104",
      district: "Chattogram",
      area: "Nasirabad",
      address: "Road 4, Nasirabad Housing Society",
      zoneName: "Outside Dhaka",
      orderStatus: OrderStatus.DISPATCHED,
      paymentStatus: PaymentStatus.UNPAID,
      courierName: "Steadfast",
      courierTrackingId: "SF-8829104",
      items: [{ sku: "STQ-KRT-SAG-M", qty: 2 }],
    },
    {
      orderNo: "STQ-DEMO-1006",
      daysAgo: 6,
      customerEmail: "rafiq.demo@stylqo.local",
      customerName: "Rafiq Hasan",
      phone: "01711000101",
      district: "Dhaka",
      area: "Bashundhara R/A",
      address: "House 14, Road 6, Block D, Bashundhara R/A",
      zoneName: "Inside Dhaka",
      orderStatus: OrderStatus.DELIVERED,
      paymentStatus: PaymentStatus.PAID,
      courierName: "Pathao Courier",
      courierTrackingId: "PC-4410291",
      items: [
        { sku: "STQ-SHRT-CHR-L", qty: 1 },
        { sku: "STQ-PNT-STN-32", qty: 1 },
      ],
    },
    {
      orderNo: "STQ-DEMO-1007",
      daysAgo: 9,
      customerEmail: "nusrat.demo@stylqo.local",
      customerName: "Nusrat Jahan",
      phone: "01811000102",
      district: "Dhaka",
      area: "Uttara",
      address: "Sector 11, Road 14, House 8",
      zoneName: "Inside Dhaka",
      couponCode: "WELCOME10",
      discountTotal: 229,
      orderStatus: OrderStatus.DELIVERED,
      paymentStatus: PaymentStatus.PAID,
      courierName: "Pathao Courier",
      courierTrackingId: "PC-4409812",
      items: [{ sku: "STQ-KRT-SAG-S", qty: 1 }],
    },
    {
      orderNo: "STQ-DEMO-1008",
      daysAgo: 11,
      customerEmail: null,
      customerName: "Sadia Islam",
      phone: "01511000303",
      district: "Sylhet",
      area: "Zindabazar",
      address: "West Zindabazar, Lane 2",
      zoneName: "Outside Dhaka",
      orderStatus: OrderStatus.DELIVERED,
      paymentStatus: PaymentStatus.PAID,
      courierName: "Steadfast",
      courierTrackingId: "SF-8812240",
      items: [{ sku: "STQ-CRD-SND-S", qty: 1 }],
    },
    {
      orderNo: "STQ-DEMO-1009",
      daysAgo: 12,
      customerEmail: "tanvir.demo@stylqo.local",
      customerName: "Tanvir Ahmed",
      phone: "01911000103",
      district: "Narayanganj",
      area: "Chashara",
      address: "Balurmath Road, House 7",
      zoneName: "Dhaka Sub-urban",
      orderStatus: OrderStatus.CANCELLED,
      paymentStatus: PaymentStatus.UNPAID,
      adminNote: "Customer requested cancellation before dispatch.",
      items: [{ sku: "STQ-TEE-OLV-M", qty: 1 }],
    },
    {
      orderNo: "STQ-DEMO-1010",
      daysAgo: 14,
      customerEmail: "farhana.demo@stylqo.local",
      customerName: "Farhana Akter",
      phone: "01611000104",
      district: "Chattogram",
      area: "Nasirabad",
      address: "Road 4, Nasirabad Housing Society",
      zoneName: "Outside Dhaka",
      orderStatus: OrderStatus.RETURNED,
      paymentStatus: PaymentStatus.REFUNDED,
      courierName: "Steadfast",
      courierTrackingId: "SF-8801195",
      adminNote: "Size mismatch returned & refunded.",
      items: [{ sku: "STQ-SHRT-SKY-M", qty: 1 }],
    },
  ];

  for (const ord of orderDefs) {
    const existing = await prisma.order.findUnique({ where: { orderNo: ord.orderNo } });
    if (existing) continue;

    const zone = zones[ord.zoneName];
    const itemsData = ord.items
      .map((i) => {
        const v = variantBySku.get(i.sku);
        if (!v) return null;
        return {
          variantId: v.id,
          productName: v.productName,
          sku: v.sku,
          size: v.size,
          color: v.color,
          imageKey: null,
          unitPrice: v.price,
          qty: i.qty,
          lineTotal: v.price * i.qty,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (itemsData.length === 0) continue;

    const subtotal = itemsData.reduce((sum, item) => sum + item.lineTotal, 0);
    const discountTotal = ord.discountTotal ?? 0;
    const deliveryFee = zone ? zone.fee : 70;
    const total = Math.max(0, subtotal - discountTotal + deliveryFee);
    const createdAt = daysAgo(ord.daysAgo);
    const user = ord.customerEmail ? customers[ord.customerEmail] : null;

    await prisma.order.create({
      data: {
        orderNo: ord.orderNo,
        userId: user?.id ?? null,
        customerName: ord.customerName,
        phone: ord.phone,
        email: user?.email ?? null,
        district: ord.district,
        area: ord.area,
        address: ord.address,
        subtotal,
        discountTotal,
        deliveryFee,
        total,
        shippingZoneId: zone?.id ?? null,
        shippingName: zone?.name ?? ord.zoneName,
        couponId: ord.couponCode ? coupons[ord.couponCode] ?? null : null,
        couponCode: ord.couponCode ?? null,
        paymentMethod: PaymentMethod.COD,
        paymentStatus: ord.paymentStatus,
        orderStatus: ord.orderStatus,
        courierName: ord.courierName ?? null,
        courierTrackingId: ord.courierTrackingId ?? null,
        adminNote: ord.adminNote ?? null,
        createdAt,
        updatedAt: createdAt,
        items: {
          create: itemsData,
        },
        statusHistory: {
          create: [
            {
              fromStatus: null,
              toStatus: OrderStatus.PENDING_CONFIRMATION,
              note: "Order placed (demo seed)",
              createdAt,
            },
            ...(ord.orderStatus !== OrderStatus.PENDING_CONFIRMATION
              ? [
                  {
                    fromStatus: OrderStatus.PENDING_CONFIRMATION,
                    toStatus: ord.orderStatus,
                    note: ord.adminNote ?? `Updated to ${ord.orderStatus}`,
                    createdAt: new Date(createdAt.getTime() + 1000 * 60 * 60 * 3),
                  },
                ]
              : []),
          ],
        },
      },
    });
  }

  // 8. Demo Wishlist items for Rafiq
  const rafiq = customers["rafiq.demo@stylqo.local"];
  const wishSlugs = [
    "textured-cuban-collar-shirt-charcoal",
    "relaxed-linen-co-ord-set-sand",
  ];
  for (const slug of wishSlugs) {
    const prod = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
    if (!prod || !rafiq) continue;
    await prisma.wishlistItem.upsert({
      where: { userId_productId: { userId: rafiq.id, productId: prod.id } },
      update: {},
      create: { userId: rafiq.id, productId: prod.id },
    });
  }

  console.log("Demo seed complete!");
  console.log("  Products added/ensured:", productDefs.length);
  console.log("  Coupons added/ensured:", couponDefs.length, "(WELCOME10, FLAT200, OLDEXPIRED, MAXEDOUT)");
  console.log("  Customers added/ensured:", customerDefs.length, `(password: ${demoPassword})`);
  console.log("  Orders added/ensured:", orderDefs.length, "(STQ-DEMO-1001 .. STQ-DEMO-1010)");
}

main()
  .catch((err) => {
    console.error("Demo seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
