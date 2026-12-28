"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getMediaUrl, slugify } from "@/lib/format";
import {
  deleteCollectionAction,
  saveCollectionAction,
} from "@/server/actions/catalog.actions";
import { ImageUploader, type UploadedImageItem } from "../Image/image-uploader";

interface CollectionRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  bannerKey: string | null;
  sortOrder: number;
  isFeatured: boolean;
  isActive: boolean;
  _count: { products: number };
}

export function CollectionsManager({
  collections,
}: {
  collections: CollectionRow[];
}) {
  const [isPending, startTransition] = useTransition();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<UploadedImageItem[]>([]);
  const [sortOrder, setSortOrder] = useState("0");
  const [isFeatured, setIsFeatured] = useState(true);
  const [isActive, setIsActive] = useState(true);

  function resetForm() {
    setEditingId(null);
    setName("");
    setSlug("");
    setDescription("");
    setImages([]);
    setSortOrder("0");
    setIsFeatured(true);
    setIsActive(true);
  }

  function startEdit(col: CollectionRow) {
    setEditingId(col.id);
    setName(col.name);
    setSlug(col.slug);
    setDescription(col.description ?? "");
    setImages(
      col.bannerKey ? [{ objectKey: col.bannerKey, isPrimary: true }] : [],
    );
    setSortOrder(String(col.sortOrder));
    setIsFeatured(col.isFeatured);
    setIsActive(col.isActive);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveCollectionAction({
        id: editingId ?? undefined,
        name,
        slug: slug || slugify(name),
        description,
        bannerKey: images[0]?.objectKey ?? null,
        sortOrder: Number(sortOrder) || 0,
        isFeatured,
        isActive,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Save failed");
        return;
      }
      toast.success(editingId ? "Collection updated" : "Collection created");
      resetForm();
    });
  }

  function handleDelete(id: string) {
    if (!confirm("Delete this collection?")) return;
    startTransition(async () => {
      const res = await deleteCollectionAction(id);
      if (!res.ok) {
        toast.error(res.error ?? "Delete failed");
        return;
      }
      toast.success("Collection deleted");
      if (editingId === id) resetForm();
    });
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-4 lg:self-start"
      >
        <h2 className="text-xs font-semibold uppercase tracking-wider text-espresso">
          {editingId ? "Edit Collection" : "New Collection"}
        </h2>

        <div className="space-y-1">
          <label className="text-xs text-taupe">Name *</label>
          <input
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!editingId) setSlug(slugify(e.target.value));
            }}
            placeholder="e.g., Eid Collection"
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs text-taupe">Slug *</label>
          <input
            required
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs text-taupe">Description</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-taupe">Collection Image</label>
          <ImageUploader
            images={images}
            onChange={setImages}
            folder="collections"
            multiple={false}
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs text-taupe">Sort Order</label>
          <input
            type="number"
            min={0}
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="h-9 w-24 rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>

        <div className="flex gap-5">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-espresso">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="accent-espresso"
            />
            Featured on Home
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-espresso">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-espresso"
            />
            Active
          </label>
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={isPending}
            className="h-9 flex-1 rounded-md bg-espresso text-xs font-medium text-ivory hover:bg-espresso-soft disabled:opacity-50"
          >
            {editingId ? "Update" : "Create"}
          </button>
          {editingId ? (
            <button
              type="button"
              onClick={resetForm}
              className="h-9 rounded-md border border-border px-3 text-xs text-taupe hover:text-espresso"
            >
              Cancel
            </button>
          ) : null}
        </div>
      </form>

      <div className="overflow-x-auto rounded-xl border border-border bg-card lg:col-span-8">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-secondary/40 text-xs uppercase tracking-wider text-taupe">
            <tr>
              <th className="px-4 py-3 font-medium">Collection</th>
              <th className="px-4 py-3 text-center font-medium">Products</th>
              <th className="px-4 py-3 font-medium">Flags</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {collections.map((col) => (
              <tr key={col.id} className="hover:bg-secondary/20">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded bg-surface">
                      {col.bannerKey ? (
                        <Image
                          src={getMediaUrl(col.bannerKey)}
                          alt={col.name}
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                      ) : null}
                    </div>
                    <div>
                      <p className="font-medium text-espresso">{col.name}</p>
                      <p className="text-xs text-taupe">/{col.slug}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-center tabular-nums text-espresso">
                  {col._count.products}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <span
                      className={
                        col.isActive
                          ? "rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800"
                          : "rounded-full bg-stone-200 px-2 py-0.5 text-stone-700"
                      }
                    >
                      {col.isActive ? "Active" : "Hidden"}
                    </span>
                    {col.isFeatured ? (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">
                        Featured
                      </span>
                    ) : null}
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(col)}
                      className="rounded p-1.5 text-taupe hover:bg-secondary hover:text-espresso"
                      aria-label="Edit"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(col.id)}
                      className="rounded p-1.5 text-taupe hover:bg-rose-50 hover:text-rose-700"
                      aria-label="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
