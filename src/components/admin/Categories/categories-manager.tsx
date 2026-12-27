"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getMediaUrl, slugify } from "@/lib/format";
import {
  ImageUploader,
  type UploadedImageItem,
} from "@/components/admin/Image/image-uploader";
import {
  deleteCategoryAction,
  saveCategoryAction,
} from "@/server/actions/catalog.actions";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageKey: string | null;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  _count: { products: number };
}

export function CategoriesManager({
  categories,
}: {
  categories: CategoryRow[];
}) {
  const [isPending, startTransition] = useTransition();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<UploadedImageItem[]>([]);
  const [parentId, setParentId] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);

  function resetForm() {
    setEditingId(null);
    setName("");
    setSlug("");
    setDescription("");
    setImages([]);
    setParentId("");
    setSortOrder("0");
    setIsActive(true);
  }

  function startEdit(cat: CategoryRow) {
    setEditingId(cat.id);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description ?? "");
    setImages(
      cat.imageKey
        ? [{ objectKey: cat.imageKey, isPrimary: true }]
        : [],
    );
    setParentId(cat.parentId ?? "");
    setSortOrder(String(cat.sortOrder));
    setIsActive(cat.isActive);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveCategoryAction({
        id: editingId ?? undefined,
        name,
        slug: slug || slugify(name),
        description,
        imageKey: images[0]?.objectKey ?? null,
        parentId: parentId || null,
        sortOrder: Number(sortOrder) || 0,
        isActive,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Save failed");
        return;
      }
      toast.success(editingId ? "Category updated" : "Category created");
      resetForm();
    });
  }

  function handleDelete(id: string) {
    if (!confirm("Delete this category? Products will become uncategorized.")) {
      return;
    }
    startTransition(async () => {
      const res = await deleteCategoryAction(id);
      if (!res.ok) {
        toast.error(res.error ?? "Delete failed");
        return;
      }
      toast.success("Category deleted");
      if (editingId === id) resetForm();
    });
  }

  const parentMap = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-4 lg:self-start"
      >
        <h2 className="text-xs font-semibold uppercase tracking-wider text-espresso">
          {editingId ? "Edit Category" : "New Category"}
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
            placeholder="e.g., Polo Shirts"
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
          <label className="text-xs text-taupe">Parent Category</label>
          <select
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
          >
            <option value="">None (Top level)</option>
            {categories
              .filter((c) => c.id !== editingId)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-xs text-taupe">Description</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs text-taupe">Category Image</label>
          <ImageUploader
            images={images}
            onChange={setImages}
            folder="categories"
            multiple={false}
          />
        </div>

        <div className="flex items-center gap-4">
          <div className="w-24 space-y-1">
            <label className="text-xs text-taupe">Order</label>
            <input
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
            />
          </div>

          <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm text-espresso">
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

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card lg:col-span-8">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-secondary/40 text-xs uppercase tracking-wider text-taupe">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Parent</th>
              <th className="px-4 py-3 text-center font-medium">Products</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {categories.map((cat) => (
              <tr key={cat.id} className="hover:bg-secondary/20">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {cat.imageKey ? (
                      <Image
                        src={getMediaUrl(cat.imageKey)}
                        alt=""
                        width={40}
                        height={40}
                        className="h-10 w-10 rounded object-cover"
                      />
                    ) : null}
                    <div>
                      <p className="font-medium text-espresso">{cat.name}</p>
                      <p className="text-xs text-taupe">/{cat.slug}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-taupe">
                  {cat.parentId
                    ? (parentMap.get(cat.parentId) ?? "—")
                    : "Top level"}
                </td>
                <td className="px-4 py-3 text-center tabular-nums text-espresso">
                  {cat._count.products}
                </td>
                <td className="px-4 py-3 text-xs">
                  <span
                    className={
                      cat.isActive
                        ? "rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800"
                        : "rounded-full bg-stone-200 px-2 py-0.5 text-stone-700"
                    }
                  >
                    {cat.isActive ? "Active" : "Hidden"}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(cat)}
                      className="rounded p-1.5 text-taupe hover:bg-secondary hover:text-espresso"
                      aria-label="Edit"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat.id)}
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
