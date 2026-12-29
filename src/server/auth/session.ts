import { io } from "next/cache";
import { cookies } from "next/headers";
import {
  SESSION_MAX_AGE_SEC,
  signSessionTokenWithEnv,
  verifySessionTokenWithEnv,
} from "@/lib/auth-tokens";
import type { UserRole } from "@/generated/prisma/client";

export const SESSION_COOKIE_NAME = "stylqo_session";

export interface SessionPayload {
  sub: string; // User ID
  role: UserRole;
  name: string;
  email: string;
  sv: number; // User.sessionVersion
}

export async function signSessionToken(
  payload: SessionPayload,
): Promise<string> {
  return signSessionTokenWithEnv(payload);
}

export async function verifySessionToken(
  token: string | undefined,
): Promise<SessionPayload | null> {
  const payload = await verifySessionTokenWithEnv(token);
  if (!payload) return null;
  return {
    sub: payload.sub,
    role: payload.role as UserRole,
    name: payload.name,
    email: payload.email,
    sv: payload.sv,
  };
}

export async function setSessionCookie(payload: SessionPayload): Promise<void> {
  const token = await signSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  await io();
  return verifySessionToken(token);
}
