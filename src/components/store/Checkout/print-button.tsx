"use client";

import { Download } from "lucide-react";

export function PrintButton({
  label = "Download Invoice",
}: {
  label?: string;
} = {}) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-5 py-2.5 text-sm font-medium text-espresso transition hover:border-espresso print:hidden"
    >
      <Download className="h-4 w-4" />
      {label}
    </button>
  );
}
