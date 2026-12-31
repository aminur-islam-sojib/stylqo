import { SignJWT, jwtVerify } from "jose";
import {
  getAuthSecretKey,
  JWT_ISSUER,
  ORDER_RECEIPT_AUDIENCE,
  SESSION_AUDIENCE,
} from "./auth-config";

export const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 days
export const RECEIPT_MAX_AGE_SEC = 60 * 60; // 1 hour

export interface SessionTokenPayload {
  sub: string;
  role: string;
  name: string;
  email: string;
  sv: number; // User.sessionVersion
}

export function isSessionVersionValid(
  tokenVersion: number | undefined,
  currentUserVersion: number,
): boolean {
  return (
    typeof tokenVersion === "number" &&
    Number.isInteger(tokenVersion) &&
    tokenVersion === currentUserVersion
  );
}

export async function signSessionTokenWithKey(
  payload: SessionTokenPayload,
  secretKey: Uint8Array,
  expirationTime: string | number = `${SESSION_MAX_AGE_SEC}s`,
): Promise<string> {
  return new SignJWT({
    sub: payload.sub,
    role: payload.role,
    name: payload.name,
    email: payload.email,
    sv: payload.sv,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(JWT_ISSUER)
    .setAudience(SESSION_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(expirationTime)
    .sign(secretKey);
}

export async function verifySessionTokenWithKey(
  token: string | undefined,
  secretKey: Uint8Array,
): Promise<SessionTokenPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey, {
      issuer: JWT_ISSUER,
      audience: SESSION_AUDIENCE,
      algorithms: ["HS256"],
    });
    if (
      typeof payload.sub !== "string" ||
      typeof payload.role !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.sv !== "number" ||
      !Number.isInteger(payload.sv)
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      role: payload.role,
      name: typeof payload.name === "string" ? payload.name : "",
      email: payload.email,
      sv: payload.sv,
    };
  } catch {
    return null;
  }
}

export async function signReceiptTokenWithKey(
  orderNos: string[],
  secretKey: Uint8Array,
  expirationTime: string | number = `${RECEIPT_MAX_AGE_SEC}s`,
): Promise<string> {
  return new SignJWT({ orders: orderNos })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(JWT_ISSUER)
    .setAudience(ORDER_RECEIPT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(expirationTime)
    .sign(secretKey);
}

export async function verifyReceiptTokenWithKey(
  token: string | undefined,
  secretKey: Uint8Array,
): Promise<string[]> {
  if (!token) return [];
  try {
    const { payload } = await jwtVerify(token, secretKey, {
      issuer: JWT_ISSUER,
      audience: ORDER_RECEIPT_AUDIENCE,
      algorithms: ["HS256"],
    });
    if (!Array.isArray(payload.orders)) return [];
    return payload.orders
      .filter((v): v is string => typeof v === "string" && v.length > 0)
      .map((v) => v.toUpperCase());
  } catch {
    return [];
  }
}

export function signSessionTokenWithEnv(payload: SessionTokenPayload) {
  return signSessionTokenWithKey(payload, getAuthSecretKey());
}

export function verifySessionTokenWithEnv(token: string | undefined) {
  return verifySessionTokenWithKey(token, getAuthSecretKey());
}

export function signReceiptTokenWithEnv(orderNos: string[]) {
  return signReceiptTokenWithKey(orderNos, getAuthSecretKey());
}

export function verifyReceiptTokenWithEnv(token: string | undefined) {
  return verifyReceiptTokenWithKey(token, getAuthSecretKey());
}
