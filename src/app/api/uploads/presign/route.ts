import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import { verifyStaffApi } from "@/server/auth/guards";
import { createPresignedImageUpload } from "@/server/adapters/storage.adapter";

const presignSchema = z.object({
  folder: z.enum(["products", "categories", "collections", "hero"]).default("products"),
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

  const rate = await checkRateLimit({
    key: `rl:upload:user:${user.id}`,
    limit: 30,
    windowSec: 600,
  });
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many upload requests. Please try again shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      },
    );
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
    console.error("[uploads/presign] Failed to create upload URL:", err);
    return NextResponse.json(
      { error: "Could not prepare image upload. Please try again." },
      { status: 500 },
    );
  }
}
