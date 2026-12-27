import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyStaffApi } from "@/server/auth/guards";
import { createPresignedImageUpload } from "@/server/adapters/storage.adapter";

const presignSchema = z.object({
  folder: z.enum(["products", "categories", "collections"]).default("products"),
  contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  sizeBytes: z
    .number()
    .int()
    .min(1)
    .max(5 * 1024 * 1024),
});

export async function POST(req: Request) {
  const user = await verifyStaffApi();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = presignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid upload request" },
      { status: 400 },
    );
  }

  try {
    const result = await createPresignedImageUpload(parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload setup failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
