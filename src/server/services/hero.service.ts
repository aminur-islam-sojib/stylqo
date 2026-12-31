import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/server/db/prisma";
import { getMediaUrl } from "@/lib/format";
import type { HeroSlide } from "@/components/store/Home/hero-carousel";

export async function getActiveHeroSlides(): Promise<HeroSlide[]> {
  "use cache";
  cacheTag("hero-slides");
  cacheLife("hours");

  const rows = await prisma.heroSlide.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return rows.map((row) => ({
    eyebrow: row.eyebrow,
    title: row.title,
    description: row.description,
    outfitName: row.outfitName,
    primaryCta: { label: row.primaryLabel, href: row.primaryHref },
    secondaryCta: {
      label: row.secondaryLabel || "Shop All",
      href: row.secondaryHref || "/shop",
    },
    modelSrc: getMediaUrl(row.imageKey),
  }));
}
