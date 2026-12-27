"use client";

import { useState, useTransition } from "react";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { formatBDT } from "@/lib/format";
import { saveShippingZoneAction } from "@/server/actions/settings.actions";

interface ZoneRow {
  id: string;
  name: string;
  fee: number;
  estimatedDays: string | null;
  sortOrder: number;
  isActive: boolean;
}

export function ShippingManager({ zones }: { zones: ZoneRow[] }) {
  const [isPending, startTransition] = useTransition();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [fee, setFee] = useState("");
  const [estimatedDays, setEstimatedDays] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);

  function reset() {
    setEditingId(null);
    setName("");
    setFee("");
    setEstimatedDays("");
    setSortOrder("0");
    setIsActive(true);
  }

  function startEdit(z: ZoneRow) {
    setEditingId(z.id);
    setName(z.name);
    setFee(String(z.fee));
    setEstimatedDays(z.estimatedDays ?? "");
    setSortOrder(String(z.sortOrder));
    setIsActive(z.isActive);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveShippingZoneAction({
        id: editingId ?? undefined,
        name,
        fee: Math.max(0, Number(fee) || 0),
        estimatedDays,
        sortOrder: Number(sortOrder) || 0,
        isActive,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Failed to save");
        return;
      }
      toast.success(editingId ? "Zone updated" : "Zone created");
      reset();
    });
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-4 lg:self-start"
      >
        <h2 className="text-xs font-semibold uppercase tracking-wider text-espresso">
          {editingId ? "Edit Delivery Zone" : "Add Delivery Zone"}
        </h2>

        <div className="space-y-1">
          <label className="text-xs text-taupe">Zone Name *</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Inside Dhaka"
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-taupe">Fee (BDT) *</label>
            <input
              required
              type="number"
              min={0}
              value={fee}
              onChange={(e) => setFee(e.target.value)}
              placeholder="70"
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-taupe">Sort Order</label>
            <input
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs text-taupe">Estimated Delivery</label>
          <input
            value={estimatedDays}
            onChange={(e) => setEstimatedDays(e.target.value)}
            placeholder="1-2 days"
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-espresso">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="accent-espresso"
          />
          Active at checkout
        </label>

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={isPending}
            className="h-9 flex-1 rounded-md bg-espresso text-xs font-medium text-ivory hover:bg-espresso-soft disabled:opacity-50"
          >
            {editingId ? "Update Zone" : "Add Zone"}
          </button>
          {editingId ? (
            <button
              type="button"
              onClick={reset}
              className="h-9 rounded-md border border-border px-3 text-xs text-taupe"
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
              <th className="px-4 py-3 font-medium">Zone</th>
              <th className="px-4 py-3 font-medium">Estimated</th>
              <th className="px-4 py-3 text-right font-medium">Fee</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Edit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {zones.map((z) => (
              <tr key={z.id} className="hover:bg-secondary/20">
                <td className="px-4 py-3 font-medium text-espresso">
                  {z.name}
                </td>
                <td className="px-4 py-3 text-xs text-taupe">
                  {z.estimatedDays ?? "—"}
                </td>
                <td className="px-4 py-3 text-right font-medium tabular-nums text-espresso">
                  {formatBDT(z.fee)}
                </td>
                <td className="px-4 py-3 text-xs">
                  <span
                    className={
                      z.isActive
                        ? "rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800"
                        : "rounded-full bg-stone-200 px-2 py-0.5 text-stone-700"
                    }
                  >
                    {z.isActive ? "Active" : "Disabled"}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => startEdit(z)}
                    className="rounded p-1.5 text-taupe hover:bg-secondary hover:text-espresso"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
