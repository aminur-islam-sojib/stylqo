"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getMediaUrl } from "@/lib/format";
import {
  deleteHeroSlideAction,
  saveHeroSlideAction,
} from "@/server/actions/hero.actions";
import {
  ImageUploader,
  type UploadedImageItem,
} from "@/components/admin/Image/image-uploader";

export interface HeroSlideRow {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  outfitName: string;
  imageKey: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string | null;
  secondaryHref: string | null;
  sortOrder: number;
  isActive: boolean;
}

const EMPTY_FORM = {
  id: undefined as string | undefined,
  eyebrow: "",
  title: "",
  description: "",
  outfitName: "",
  primaryLabel: "Shop Collection",
  primaryHref: "/shop",
  secondaryLabel: "New Arrivals",
  secondaryHref: "/collection/new-arrivals",
  sortOrder: 0,
  isActive: true,
};

export function HeroManager({ slides }: { slides: HeroSlideRow[] }) {
  const [isPending, startTransition] = useTransition();
  const [form, setForm] = useState(EMPTY_FORM);
  const [images, setImages] = useState<UploadedImageItem[]>([]);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function resetForm() {
    setForm(EMPTY_FORM);
    setImages([]);
  }

  function startEdit(slide: HeroSlideRow) {
    setForm({
      id: slide.id,
      eyebrow: slide.eyebrow,
      title: slide.title,
      description: slide.description,
      outfitName: slide.outfitName,
      primaryLabel: slide.primaryLabel,
      primaryHref: slide.primaryHref,
      secondaryLabel: slide.secondaryLabel ?? "",
      secondaryHref: slide.secondaryHref ?? "",
      sortOrder: slide.sortOrder,
      isActive: slide.isActive,
    });
    setImages([{ objectKey: slide.imageKey, isPrimary: true }]);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const imageKey = images[0]?.objectKey;
    if (!imageKey) {
      toast.error("Please upload a hero image first");
      return;
    }

    startTransition(async () => {
      const res = await saveHeroSlideAction({
        ...form,
        imageKey,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Failed to save slide");
        return;
      }
      toast.success(form.id ? "Hero slide updated" : "Hero slide added");
      resetForm();
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      const res = await deleteHeroSlideAction(id);
      if (!res.ok) {
        toast.error(res.error ?? "Failed to delete slide");
        return;
      }
      toast.success("Hero slide deleted");
      if (form.id === id) resetForm();
    });
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-5 lg:self-start"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-espresso">
            {form.id ? "Edit Slide" : "Add Hero Slide"}
          </h2>
          {form.id ? (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-taupe underline underline-offset-4 hover:text-espresso"
            >
              Cancel
            </button>
          ) : null}
        </div>

        <ImageUploader
          images={images}
          onChange={setImages}
          folder="hero"
          multiple={false}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="text-xs text-taupe">Eyebrow *</label>
            <input
              required
              value={form.eyebrow}
              onChange={(e) => update("eyebrow", e.target.value)}
              placeholder="Modern Fashion Store"
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-taupe">Outfit / Alt Name *</label>
            <input
              required
              value={form.outfitName}
              onChange={(e) => update("outfitName", e.target.value)}
              placeholder="Relaxed Knit Pullover"
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs text-taupe">Headline *</label>
          <textarea
            required
            rows={2}
            value={form.title}
            onChange={(e) => update("title", e.target.value)}
            placeholder={"Quiet style,\nbuilt for daily wear."}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs text-taupe">Description *</label>
          <textarea
            required
            rows={2}
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
            placeholder="Timeless pieces. Effortless looks."
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="text-xs text-taupe">Primary Button *</label>
            <input
              required
              value={form.primaryLabel}
              onChange={(e) => update("primaryLabel", e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-taupe">Primary Link *</label>
            <input
              required
              value={form.primaryHref}
              onChange={(e) => update("primaryHref", e.target.value)}
              placeholder="/shop"
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-taupe">Secondary Button</label>
            <input
              value={form.secondaryLabel}
              onChange={(e) => update("secondaryLabel", e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-taupe">Secondary Link</label>
            <input
              value={form.secondaryHref}
              onChange={(e) => update("secondaryHref", e.target.value)}
              placeholder="/collection/new-arrivals"
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 pt-1">
          <div className="flex items-center gap-2">
            <label className="text-xs text-taupe">Order</label>
            <input
              type="number"
              min={0}
              value={form.sortOrder}
              onChange={(e) => update("sortOrder", Number(e.target.value) || 0)}
              className="h-8 w-20 rounded-md border border-border bg-background px-2 text-sm text-espresso outline-none focus:border-espresso"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-espresso">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => update("isActive", e.target.checked)}
              className="h-4 w-4 accent-espresso"
            />
            Active
          </label>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="h-9 w-full rounded-md bg-espresso text-xs font-medium text-ivory hover:bg-espresso-soft disabled:opacity-50"
        >
          {form.id ? "Update Slide" : "Add Slide"}
        </button>
      </form>

      <div className="space-y-3 lg:col-span-7">
        {slides.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-sm text-taupe">
            No custom hero slides yet. The homepage is currently showing the 3 default slides. Add your first slide on the left to take over the hero carousel.
          </div>
        ) : (
          slides.map((slide) => (
            <div
              key={slide.id}
              className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center"
            >
              <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-lg bg-secondary/50">
                <Image
                  src={getMediaUrl(slide.imageKey)}
                  alt={slide.outfitName}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-taupe">
                    {slide.eyebrow}
                  </span>
                  <span
                    className={
                      slide.isActive
                        ? "rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-800"
                        : "rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-medium text-stone-700"
                    }
                  >
                    {slide.isActive ? "Active" : "Hidden"}
                  </span>
                  <span className="text-[11px] text-taupe">
                    #{slide.sortOrder}
                  </span>
                </div>
                <p className="truncate font-serif text-lg font-semibold text-espresso">
                  {slide.title.replace(/\n/g, " ")}
                </p>
                <p className="line-clamp-2 text-xs text-taupe">
                  {slide.description}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => startEdit(slide)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border text-espresso hover:bg-secondary/50"
                  title="Edit slide"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleDelete(slide.id)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border text-rose-700 hover:bg-rose-50"
                  title="Delete slide"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
