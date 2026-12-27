"use client";

import { useState, useTransition } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import type { OrderStatus } from "@/generated/prisma/client";
import {
  ALLOWED_ORDER_TRANSITIONS,
  ORDER_STATUS_LABELS,
} from "@/lib/constants";
import {
  updateOrderMetaAction,
  updateOrderStatusAction,
} from "@/server/actions/order.actions";

interface OrderDetailActionsProps {
  orderId: string;
  currentStatus: OrderStatus;
  stockRestored: boolean;
  initialCourierName: string;
  initialTrackingId: string;
  initialAdminNote: string;
}

export function OrderDetailActions({
  orderId,
  currentStatus,
  stockRestored,
  initialCourierName,
  initialTrackingId,
  initialAdminNote,
}: OrderDetailActionsProps) {
  const allowedNext = ALLOWED_ORDER_TRANSITIONS[currentStatus] ?? [];

  const [selectedStatus, setSelectedStatus] = useState<OrderStatus | "">(
    allowedNext[0] ?? "",
  );
  const [statusNote, setStatusNote] = useState("");
  const [restoreStock, setRestoreStock] = useState(true);
  const [isUpdatingStatus, startStatusTransition] = useTransition();

  const [courierName, setCourierName] = useState(initialCourierName);
  const [trackingId, setTrackingId] = useState(initialTrackingId);
  const [adminNote, setAdminNote] = useState(initialAdminNote);
  const [isSavingMeta, startMetaTransition] = useTransition();

  const showRestockToggle =
    !stockRestored &&
    (selectedStatus === "CANCELLED" || selectedStatus === "RETURNED");

  function handleStatusUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedStatus) return;

    startStatusTransition(async () => {
      const res = await updateOrderStatusAction({
        orderId,
        toStatus: selectedStatus,
        note: statusNote || undefined,
        restoreStock: showRestockToggle ? restoreStock : false,
      });

      if (!res.ok) {
        toast.error(res.error ?? "Status update failed");
        return;
      }

      toast.success(`Moved to ${ORDER_STATUS_LABELS[selectedStatus]}`);
      setStatusNote("");
      const nextAfter = ALLOWED_ORDER_TRANSITIONS[selectedStatus] ?? [];
      setSelectedStatus(nextAfter[0] ?? "");
    });
  }

  function handleMetaSave(e: React.FormEvent) {
    e.preventDefault();
    startMetaTransition(async () => {
      const res = await updateOrderMetaAction({
        orderId,
        courierName,
        courierTrackingId: trackingId,
        adminNote,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Failed to save details");
        return;
      }
      toast.success("Order details saved");
    });
  }

  return (
    <div className="space-y-5 print:hidden">
      {/* Status Transition Card */}
      <div className="rounded-xl border border-border bg-card p-5">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-espresso">
          Update Status
        </h2>

        {allowedNext.length === 0 ? (
          <p className="text-sm text-taupe">
            This order is in a final state ({ORDER_STATUS_LABELS[currentStatus]}
            ).
            {stockRestored ? " Stock has been restored." : ""}
          </p>
        ) : (
          <form onSubmit={handleStatusUpdate} className="space-y-3">
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as OrderStatus)}
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
            >
              {allowedNext.map((st) => (
                <option key={st} value={st}>
                  {ORDER_STATUS_LABELS[st]}
                </option>
              ))}
            </select>

            <input
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="Optional note (e.g., Confirmed via call)"
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
            />

            {showRestockToggle ? (
              <label className="flex cursor-pointer items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                <input
                  type="checkbox"
                  checked={restoreStock}
                  onChange={(e) => setRestoreStock(e.target.checked)}
                  className="accent-espresso"
                />
                Restore ordered quantities back to inventory
              </label>
            ) : null}

            <button
              type="submit"
              disabled={isUpdatingStatus || !selectedStatus}
              className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-espresso text-xs font-medium text-ivory transition hover:bg-espresso-soft disabled:opacity-50"
            >
              {isUpdatingStatus ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : null}
              Apply Status Change
            </button>
          </form>
        )}
      </div>

      {/* Courier & Internal Notes */}
      <form
        onSubmit={handleMetaSave}
        className="space-y-3 rounded-xl border border-border bg-card p-5"
      >
        <h2 className="text-xs font-semibold uppercase tracking-wider text-espresso">
          Courier & Internal Notes
        </h2>

        <div className="space-y-1">
          <label className="text-[11px] font-medium text-taupe">
            Courier (e.g., Steadfast, Pathao, RedX)
          </label>
          <input
            value={courierName}
            onChange={(e) => setCourierName(e.target.value)}
            placeholder="Courier name"
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-medium text-taupe">
            Tracking ID / Consignment ID
          </label>
          <input
            value={trackingId}
            onChange={(e) => setTrackingId(e.target.value)}
            placeholder="e.g., SF-928374"
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-medium text-taupe">
            Internal Note (Staff Only)
          </label>
          <textarea
            rows={3}
            value={adminNote}
            onChange={(e) => setAdminNote(e.target.value)}
            placeholder="Call log, delivery timing, exchange notes..."
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>

        <button
          type="submit"
          disabled={isSavingMeta}
          className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-espresso text-xs font-medium text-espresso transition hover:bg-secondary disabled:opacity-50"
        >
          {isSavingMeta ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          Save Details
        </button>
      </form>
    </div>
  );
}
