"use client";

import { useRouter, useSearchParams } from "next/navigation";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";
import { formatBDT } from "@/lib/format";

export interface SalesPoint {
  label: string;
  revenue: number;
  orders: number;
}

export type RangeKey = "7d" | "30d" | "90d" | "1y";

const RANGES: { key: RangeKey; label: string }[] = [
  { key: "7d", label: "7D" },
  { key: "30d", label: "30D" },
  { key: "90d", label: "90D" },
  { key: "1y", label: "1Y" },
];

function formatCompactBDT(value: number): string {
  if (value >= 100000) return `${(value / 1000).toFixed(0)}K`;
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(value);
}

export function SalesOverviewChart({
  data,
  range,
}: {
  data: SalesPoint[];
  range: RangeKey;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function handleRangeChange(next: RangeKey) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("range", next);
    router.push(`/admin?${params.toString()}`, { scroll: false });
  }

  return (
    <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-sans text-2xl font-semibold text-espresso">
            Sales Overview
          </h2>
          <p className="text-xs text-taupe">
            Non-cancelled order revenue over time
          </p>
        </div>

        <div className="inline-flex items-center rounded-full border border-border bg-[#FAF9F7] p-1">
          {RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => handleRangeChange(r.key)}
              className={cn(
                "rounded-full px-3.5 py-1 text-xs font-medium transition-colors",
                range === r.key
                  ? "bg-[#1C1510] text-white"
                  : "text-taupe hover:text-espresso",
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="h-65 w-full sm:h-72.5">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={data}
            margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
          >
            <defs>
              <linearGradient id="stylqoSalesFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2E160A" stopOpacity={0.18} />
                <stop offset="100%" stopColor="#2E160A" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid
              stroke="#EFECE8"
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#6E6A66", fontSize: 11 }}
              minTickGap={24}
              dy={8}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#6E6A66", fontSize: 11 }}
              tickFormatter={formatCompactBDT}
            />
            <Tooltip
              cursor={{
                stroke: "#2E160A",
                strokeWidth: 1,
                strokeDasharray: "4 4",
              }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                const point = payload[0].payload as SalesPoint;
                return (
                  <div className="rounded-xl border border-border bg-white px-3.5 py-2.5 shadow-md">
                    <p className="text-[11px] font-medium text-taupe">
                      {label}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold tabular-nums text-espresso">
                      {formatBDT(point.revenue)}
                    </p>
                    <p className="text-[11px] text-taupe">
                      {point.orders} {point.orders === 1 ? "order" : "orders"}
                    </p>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="revenue"
              stroke="#2E160A"
              strokeWidth={2.25}
              fill="url(#stylqoSalesFill)"
              activeDot={{
                r: 5,
                fill: "#2E160A",
                stroke: "#FFFFFF",
                strokeWidth: 2,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
