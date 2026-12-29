import "server-only";
import { cookies } from "next/headers";
import {
  RECEIPT_MAX_AGE_SEC,
  signReceiptTokenWithEnv,
  verifyReceiptTokenWithEnv,
} from "@/lib/auth-tokens";

export const ORDER_RECEIPT_COOKIE_NAME = "stylqo_order_receipt";
const MAX_RECEIPT_ORDERS = 5;

export async function grantOrderReceiptCookie(orderNo: string): Promise<void> {
  const normalized = orderNo.trim().toUpperCase();
  if (!normalized) return;

  const cookieStore = await cookies();
  const existing = await verifyReceiptTokenWithEnv(
    cookieStore.get(ORDER_RECEIPT_COOKIE_NAME)?.value,
  );
  const nextOrders = [
    normalized,
    ...existing.filter((item) => item !== normalized),
  ].slice(0, MAX_RECEIPT_ORDERS);

  const token = await signReceiptTokenWithEnv(nextOrders);
  cookieStore.set(ORDER_RECEIPT_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: RECEIPT_MAX_AGE_SEC,
  });
}

export async function hasOrderReceiptCookie(orderNo: string): Promise<boolean> {
  const normalized = orderNo.trim().toUpperCase();
  if (!normalized) return false;
  const cookieStore = await cookies();
  const orders = await verifyReceiptTokenWithEnv(
    cookieStore.get(ORDER_RECEIPT_COOKIE_NAME)?.value,
  );
  return orders.includes(normalized);
}
