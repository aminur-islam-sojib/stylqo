import { getStoredImage } from "@/server/adapters/storage.adapter";

const IMAGE_KEY_PATTERN =
  /^(?:products|categories|collections|hero)\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(?:jpg|png|webp)$/i;

export async function GET(request: Request) {
  const objectKey = new URL(request.url).searchParams.get("key");
  if (!objectKey || !IMAGE_KEY_PATTERN.test(objectKey)) {
    return Response.json({ error: "Invalid image key" }, { status: 400 });
  }

  try {
    const image = await getStoredImage(objectKey);
    if (!image.Body) {
      return new Response("Image is unavailable", { status: 502 });
    }

    const headers = new Headers({
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Type": image.ContentType ?? "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
    });
    if (image.ContentLength !== undefined) {
      headers.set("Content-Length", String(image.ContentLength));
    }

    return new Response(image.Body.transformToWebStream(), { headers });
  } catch (error) {
    if (error instanceof Error && ["NoSuchKey", "NotFound"].includes(error.name)) {
      return new Response("Image not found", { status: 404 });
    }

    console.error("Failed to read stored image", error);
    return new Response("Image storage is unavailable", { status: 502 });
  }
}
