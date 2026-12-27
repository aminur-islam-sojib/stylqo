"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label = "Print Invoice" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-espresso transition hover:border-espresso print:hidden"
    >
      <Printer className="h-4 w-4" />
      {label}
    </button>
  );
}
