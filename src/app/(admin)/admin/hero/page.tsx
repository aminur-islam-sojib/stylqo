import { HeroManager } from "@/components/admin/Hero/hero-manager";
import { requireStaff } from "@/server/auth/guards";
import { prisma } from "@/server/db/prisma";

export const instant = false;

export default async function AdminHeroPage() {
  await requireStaff();

  const slides = await prisma.heroSlide.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-sans text-3xl font-semibold text-espresso">
          Hero Slides
        </h1>
        <p className="text-sm text-taupe">
          Manage the homepage carousel slides, images, headlines, and buttons.
        </p>
      </div>
      <HeroManager slides={slides} />
    </div>
  );
}
