"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Eye,
  Loader2,
  MessageCircle,
  MoreVertical,
  Phone,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { updateOrderStatusAction } from "@/server/actions/order.actions";

const QUICK_STATUSES = [
  { value: "CONFIRMED", label: "Mark Confirmed" },
  { value: "PACKED", label: "Mark Packed" },
  { value: "DISPATCHED", label: "Mark Dispatched" },
  { value: "DELIVERED", label: "Mark Delivered" },
  { value: "CANCELLED", label: "Mark Cancelled" },
  { value: "RETURNED", label: "Mark Returned" },
] as const;

function toWhatsAppDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("880")) return digits;
  if (digits.startsWith("0")) return `88${digits}`;
  return `880${digits}`;
}

export function OrderRowActions({
  orderId,
  orderNo,
  phone,
  currentStatus,
}: {
  orderId: string;
  orderNo: string;
  phone: string;
  currentStatus: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [copied, setCopied] = useState<"no" | "phone" | null>(null);

  function copy(value: string, type: "no" | "phone") {
    navigator.clipboard?.writeText(value);
    setCopied(type);
    setTimeout(() => setCopied(null), 1400);
  }

  function handleStatusChange(nextStatus: string) {
    startTransition(async () => {
      // Match your existing Server Action signature if needed
      await updateOrderStatusAction({
        orderId,
        toStatus: nextStatus as never,
      });
      router.refresh();
    });
  }

  const availableStatuses = QUICK_STATUSES.filter(
    (s) => s.value !== currentStatus.toUpperCase(),
  );

  return (
    <div className="flex items-center justify-end gap-1.5">
      <Link
        href={`/admin/orders/${orderId}`}
        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-white px-3 text-xs font-medium text-espresso transition hover:border-espresso/40 hover:bg-surface"
      >
        <Eye className="h-3.5 w-3.5" />
        View
      </Link>

      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={isPending}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-transparent text-taupe outline-none transition hover:border-border hover:bg-surface hover:text-espresso disabled:opacity-50"
          aria-label={`Actions for order ${orderNo}`}
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <MoreVertical className="h-4 w-4" />
          )}
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={() => copy(orderNo, "no")}>
            {copied === "no" ? (
              <Check className="mr-2 h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="mr-2 h-3.5 w-3.5" />
            )}
            Copy Order No
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => copy(phone, "phone")}>
            {copied === "phone" ? (
              <Check className="mr-2 h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="mr-2 h-3.5 w-3.5" />
            )}
            Copy Phone
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() => {
              window.location.href = `tel:${phone}`;
            }}
          >
            <Phone className="mr-2 h-3.5 w-3.5" />
            Call Customer
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() => {
              const text = encodeURIComponent(
                `Hi! Regarding your STYLQO order #${orderNo}...`,
              );
              window.open(
                `https://wa.me/${toWhatsAppDigits(phone)}?text=${text}`,
                "_blank",
                "noreferrer",
              );
            }}
          >
            <MessageCircle className="mr-2 h-3.5 w-3.5" />
            WhatsApp Customer
          </DropdownMenuItem>

          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-taupe">
              Update Status
            </DropdownMenuLabel>

            {availableStatuses.map((s) => (
              <DropdownMenuItem
                key={s.value}
                onClick={() => handleStatusChange(s.value)}
              >
                {s.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
