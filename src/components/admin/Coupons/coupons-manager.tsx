"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { formatBDT } from "@/lib/format";
import {
  createCouponAction,
  toggleCouponAction,
} from "@/server/actions/settings.actions";
import type { DiscountType } from "@/generated/prisma/client";

interface CouponRow {
  id: string;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number | null;
  maxDiscount: number | null;
  usageLimit: number | null;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
}

export function CouponsManager({ coupons }: { coupons: CouponRow[] }) {
  const [isPending, startTransition] = useTransition();
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<DiscountType>("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState("");
  const [minOrderAmount, setMinOrderAmount] = useState("");
  const [maxDiscount, setMaxDiscount] = useState("");
  const [usageLimit, setUsageLimit] = useState("");
  const [expiresAt, setExpiresAt] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createCouponAction({
        code,
        discountType,
        discountValue: Number(discountValue) || 0,
        minOrderAmount: minOrderAmount ? Number(minOrderAmount) : null,
        maxDiscount: maxDiscount ? Number(maxDiscount) : null,
        usageLimit: usageLimit ? Number(usageLimit) : null,
        expiresAt: expiresAt || undefined,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Failed to create coupon");
        return;
      }
      toast.success(`Coupon ${code.toUpperCase()} created`);
      setCode("");
      setDiscountValue("");
      setMinOrderAmount("");
      setMaxDiscount("");
      setUsageLimit("");
      setExpiresAt("");
    });
  }

  function handleToggle(id: string, next: boolean) {
    startTransition(async () => {
      const res = await toggleCouponAction(id, next);
      if (!res.ok) toast.error(res.error ?? "Failed to update");
    });
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-4 lg:self-start"
      >
        <h2 className="text-xs font-semibold uppercase tracking-wider text-espresso">
          Create Coupon
        </h2>

        <div className="space-y-1">
          <label className="text-xs text-taupe">Code *</label>
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="WELCOME10"
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm uppercase text-espresso outline-none focus:border-espresso"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-taupe">Type</label>
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as DiscountType)}
              className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm text-espresso outline-none focus:border-espresso"
            >
              <option value="PERCENTAGE">% Off</option>
              <option value="FIXED">Fixed ৳</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-taupe">Value *</label>
            <input
              required
              type="number"
              min={1}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              placeholder={discountType === "PERCENTAGE" ? "10" : "150"}
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-taupe">Min Order ৳</label>
            <input
              type="number"
              min={0}
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(e.target.value)}
              placeholder="1000"
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-taupe">Max Cap ৳</label>
            <input
              type="number"
              min={0}
              value={maxDiscount}
              onChange={(e) => setMaxDiscount(e.target.value)}
              placeholder="300"
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-taupe">Usage Limit</label>
            <input
              type="number"
              min={1}
              value={usageLimit}
              onChange={(e) => setUsageLimit(e.target.value)}
              placeholder="100"
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-taupe">Expires</label>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs text-espresso outline-none focus:border-espresso"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="h-9 w-full rounded-md bg-espresso text-xs font-medium text-ivory hover:bg-espresso-soft disabled:opacity-50"
        >
          Create Coupon
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-border bg-card lg:col-span-8">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-secondary/40 text-xs uppercase tracking-wider text-taupe">
            <tr>
              <th className="px-4 py-3 font-medium">Code</th>
              <th className="px-4 py-3 font-medium">Discount</th>
              <th className="px-4 py-3 text-center font-medium">Used</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Toggle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {coupons.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-10 text-center text-sm text-taupe"
                >
                  No coupons yet.
                </td>
              </tr>
            ) : (
              coupons.map((c) => (
                <tr key={c.id} className="hover:bg-secondary/20">
                  <td className="px-4 py-3 font-semibold text-espresso">
                    {c.code}
                    {c.minOrderAmount ? (
                      <p className="text-[11px] font-normal text-taupe">
                        Min {formatBDT(c.minOrderAmount)}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-espresso">
                    {c.discountType === "PERCENTAGE"
                      ? `${c.discountValue}%`
                      : formatBDT(c.discountValue)}
                    {c.maxDiscount ? (
                      <span className="text-xs text-taupe">
                        {" "}
                        (max {formatBDT(c.maxDiscount)})
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-center tabular-nums text-espresso">
                    {c.usedCount}
                    {c.usageLimit ? ` / ${c.usageLimit}` : ""}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span
                      className={
                        c.isActive
                          ? "rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800"
                          : "rounded-full bg-stone-200 px-2 py-0.5 text-stone-700"
                      }
                    >
                      {c.isActive ? "Active" : "Paused"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleToggle(c.id, !c.isActive)}
                      className="text-xs font-medium text-espresso underline underline-offset-4"
                    >
                      {c.isActive ? "Pause" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
