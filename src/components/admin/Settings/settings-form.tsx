"use client";

import { useState, useTransition } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { saveStoreSettingsAction } from "@/server/actions/settings.actions";

interface SettingsData {
  storeName: string;
  tagline: string;
  supportPhone: string;
  whatsappNumber: string;
  supportEmail: string;
  announcementBar: string;
  facebookUrl: string;
  instagramUrl: string;
  metaPixelId: string;
  gaMeasurementId: string;
  freeShippingMin: number | null;
}

export function SettingsForm({ initial }: { initial: SettingsData }) {
  const [isPending, startTransition] = useTransition();
  const [form, setForm] = useState({
    ...initial,
    freeShippingMin:
      initial.freeShippingMin !== null ? String(initial.freeShippingMin) : "",
  });

  function update(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await saveStoreSettingsAction({
        storeName: form.storeName,
        tagline: form.tagline,
        supportPhone: form.supportPhone,
        whatsappNumber: form.whatsappNumber,
        supportEmail: form.supportEmail,
        announcementBar: form.announcementBar,
        facebookUrl: form.facebookUrl,
        instagramUrl: form.instagramUrl,
        metaPixelId: form.metaPixelId,
        gaMeasurementId: form.gaMeasurementId,
        freeShippingMin: form.freeShippingMin
          ? Number(form.freeShippingMin)
          : null,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Failed to save settings");
        return;
      }
      toast.success("Store settings saved");
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-2xl space-y-5 rounded-xl border border-border bg-card p-6"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-medium text-espresso">
            Store Name
          </label>
          <input
            required
            value={form.storeName}
            onChange={(e) => update("storeName", e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-espresso">
            Free Shipping Minimum (BDT)
          </label>
          <input
            type="number"
            min={0}
            value={form.freeShippingMin}
            onChange={(e) => update("freeShippingMin", e.target.value)}
            placeholder="e.g., 3000"
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <label className="text-xs font-medium text-espresso">Tagline</label>
          <input
            value={form.tagline}
            onChange={(e) => update("tagline", e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <label className="text-xs font-medium text-espresso">
            Top Announcement Bar
          </label>
          <input
            value={form.announcementBar}
            onChange={(e) => update("announcementBar", e.target.value)}
            placeholder="Cash on Delivery available nationwide"
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-espresso">
            Support Phone
          </label>
          <input
            value={form.supportPhone}
            onChange={(e) => update("supportPhone", e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-espresso">
            WhatsApp Number (8801...)
          </label>
          <input
            value={form.whatsappNumber}
            onChange={(e) => update("whatsappNumber", e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <label className="text-xs font-medium text-espresso">
            Support Email
          </label>
          <input
            type="email"
            value={form.supportEmail}
            onChange={(e) => update("supportEmail", e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-espresso">
            Meta Pixel ID
          </label>
          <input
            value={form.metaPixelId}
            onChange={(e) => update("metaPixelId", e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-espresso">
            GA4 Measurement ID
          </label>
          <input
            value={form.gaMeasurementId}
            onChange={(e) => update("gaMeasurementId", e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex h-10 items-center gap-2 rounded-md bg-espresso px-5 text-sm font-medium text-ivory hover:bg-espresso-soft disabled:opacity-50"
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Save className="h-4 w-4" />
        )}
        Save Settings
      </button>
    </form>
  );
}
