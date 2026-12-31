"use client";

import { useState } from "react";
import Image from "next/image";
import { Loader2, Star, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { getMediaUrl } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface UploadedImageItem {
  objectKey: string;
  altText?: string;
  colorTag?: string;
  isPrimary: boolean;
}

interface ImageUploaderProps {
  images: UploadedImageItem[];
  onChange: (images: UploadedImageItem[]) => void;
  folder?: "products" | "categories" | "collections" | "hero";
  availableColors?: string[];
  multiple?: boolean;
}

export function ImageUploader({
  images,
  onChange,
  folder = "products",
  availableColors = [],
  multiple = true,
}: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;

    const files = multiple ? Array.from(fileList) : [fileList[0]];
    setUploading(true);

    try {
      const uploaded: UploadedImageItem[] = [];

      for (const file of files) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
          toast.error(`${file.name}: only JPEG, PNG, or WebP allowed`);
          continue;
        }
        if (file.size > 5 * 1024 * 1024) {
          toast.error(`${file.name}: must be under 5 MB`);
          continue;
        }

        // 1. Request presigned PUT URL from our staff-only API
        const presignRes = await fetch("/api/uploads/presign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            folder,
            contentType: file.type,
            sizeBytes: file.size,
          }),
        });

        const presignData = await presignRes.json();
        if (!presignRes.ok) {
          toast.error(presignData.error ?? `Failed to sign ${file.name}`);
          continue;
        }

        // 2. Upload file bytes straight to S3 / R2
        const putRes = await fetch(presignData.uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": file.type },
          body: file,
        });

        if (!putRes.ok) {
          toast.error(`Upload failed for ${file.name}`);
          continue;
        }

        uploaded.push({
          objectKey: presignData.objectKey,
          altText: "",
          colorTag: "",
          isPrimary: images.length === 0 && uploaded.length === 0,
        });
      }

      if (uploaded.length > 0) {
        onChange(multiple ? [...images, ...uploaded] : [uploaded[0]]);
        toast.success(
          `Uploaded ${uploaded.length} image${uploaded.length > 1 ? "s" : ""}`,
        );
      }
    } catch {
      toast.error("Upload failed. Check storage server and CORS settings.");
    } finally {
      setUploading(false);
    }
  }

  function setPrimary(index: number) {
    onChange(
      images.map((img, i) => ({
        ...img,
        isPrimary: i === index,
      })),
    );
  }

  function updateField(
    index: number,
    field: "colorTag" | "altText",
    value: string,
  ) {
    onChange(
      images.map((img, i) => (i === index ? { ...img, [field]: value } : img)),
    );
  }

  function removeImage(index: number) {
    const next = images.filter((_, i) => i !== index);
    if (next.length > 0 && !next.some((img) => img.isPrimary)) {
      next[0] = { ...next[0], isPrimary: true };
    }
    onChange(next);
  }

  return (
    <div className="space-y-4">
      {/* Drop/Select Trigger */}
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background px-6 py-8 text-center transition hover:border-espresso/60">
        {uploading ? (
          <Loader2 className="h-7 w-7 animate-spin text-espresso" />
        ) : (
          <UploadCloud className="h-7 w-7 text-taupe" />
        )}
        <p className="mt-2 text-sm font-medium text-espresso">
          {uploading ? "Uploading..." : "Click to upload image(s)"}
        </p>
        <p className="mt-1 text-xs text-taupe">
          JPEG, PNG, or WebP · Max 5 MB each
        </p>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple={multiple}
          disabled={uploading}
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
          className="sr-only"
        />
      </label>

      {/* Preview Grid */}
      {images.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((img, idx) => (
            <div
              key={img.objectKey}
              className="overflow-hidden rounded-lg border border-border bg-card"
            >
              <div className="relative aspect-3/4 w-full bg-secondary/50">
                <Image
                  src={getMediaUrl(img.objectKey)}
                  alt={img.altText || "Uploaded image"}
                  fill
                  sizes="220px"
                  className="object-cover"
                />
                <div className="absolute right-2 top-2 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPrimary(idx)}
                    title="Set as primary image"
                    className={cn(
                      "rounded-full p-1.5 shadow-sm transition",
                      img.isPrimary
                        ? "bg-espresso text-ivory"
                        : "bg-card/90 text-espresso hover:bg-card",
                    )}
                  >
                    <Star
                      className={cn(
                        "h-3.5 w-3.5",
                        img.isPrimary && "fill-ivory",
                      )}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    title="Remove image"
                    className="rounded-full bg-card/90 p-1.5 text-rose-700 shadow-sm hover:bg-card"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {img.isPrimary ? (
                  <span className="absolute bottom-2 left-2 rounded bg-espresso/90 px-2 py-0.5 text-[10px] font-medium uppercase text-ivory">
                    Primary
                  </span>
                ) : null}
              </div>

              {folder === "products" ? (
                <div className="space-y-2 p-2.5">
                  <select
                    value={img.colorTag ?? ""}
                    onChange={(e) =>
                      updateField(idx, "colorTag", e.target.value)
                    }
                    className="h-8 w-full rounded border border-border bg-background px-2 text-xs text-espresso outline-none focus:border-espresso"
                  >
                    <option value="">All colors</option>
                    {availableColors.map((color) => (
                      <option key={color} value={color}>
                        {color}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
