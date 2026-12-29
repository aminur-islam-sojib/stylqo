import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const ORDER_RECEIPT_COOKIE_NAME = "stylqo_order_receipt";
const RECEIPT_MAX_AGE_SEC = 60 * 60; // 1 hour
const MAX_RECEIPT_ORDERS = 5;

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET must be set and at least 16 characters long");
  }
  return new TextEncoder().encode(secret);
}

async function signReceiptToken(orderNos: string[]): Promise<string> {
  return new SignJWT({ orders: orderNos })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${RECEIPT_MAX_AGE_SEC}s`)
    .sign(getSecretKey());
}

async function verifyReceiptToken(
  token: string | undefined,
): Promise<string[]> {
  if (!token) return [];
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!Array.isArray(payload.orders)) return [];
    return payload.orders
      .filter((v): v is string => typeof v === "string" && v.length > 0)
      .map((v) => v.toUpperCase());
  } catch {
    return [];
  }
}

export async function grantOrderReceiptCookie(orderNo: string): Promise<void> {
  const normalized = orderNo.trim().toUpperCase();
  if (!normalized) return;

  const cookieStore = await cookies();
  const existing = await verifyReceiptToken(
    cookieStore.get(ORDER_RECEIPT_COOKIE_NAME)?.value,
  );
  const nextOrders = [
    normalized,
    ...existing.filter((item) => item !== normalized),
  ].slice(0, MAX_RECEIPT_ORDERS);

  const token = await signReceiptToken(nextOrders);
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
  const orders = await verifyReceiptToken(
    cookieStore.get(ORDER_RECEIPT_COOKIE_NAME)?.value,
  );
  return orders.includes(normalized);
}
