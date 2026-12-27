"use client";

import { useState } from "react";
import { Ruler } from "lucide-react";
import type { SizeChartData } from "@/types/catalog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function SizeGuideModal({ sizeChart }: { sizeChart: SizeChartData }) {
  const [open, setOpen] = useState(false);

  if (!sizeChart.rows || sizeChart.rows.length === 0) return null;

  const columns = Object.keys(sizeChart.rows[0]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-taupe underline underline-offset-4 transition hover:text-espresso"
      >
        <Ruler className="h-3.5 w-3.5" />
        Size Guide
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="bg-card sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl text-espresso">
              Size Guide
            </DialogTitle>
            <p className="text-xs text-taupe">
              All measurements are in {sizeChart.unit || "inches"}.
            </p>
          </DialogHeader>

          <div className="mt-2 overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-secondary/70 text-xs uppercase tracking-wider text-espresso">
                <tr>
                  {columns.map((col) => (
                    <th key={col} className="px-4 py-2.5 font-semibold">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sizeChart.rows.map((row, idx) => (
                  <tr key={idx} className="bg-card">
                    {columns.map((col) => (
                      <td
                        key={col}
                        className="px-4 py-2.5 tabular-nums text-espresso"
                      >
                        {row[col] ?? "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
