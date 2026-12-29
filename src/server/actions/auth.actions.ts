"use server";

import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import { loginSchema, registerSchema } from "@/lib/validators/auth.schema";
import { getClientIpFromHeaders } from "@/lib/client-ip";
import { normalizeBDPhone } from "@/lib/format";
import { checkRateLimit } from "@/lib/rate-limit";
import { sanitizeNextPath } from "@/lib/safe-redirect";
import { hashIp } from "@/server/services/order.service";
import { clearSessionCookie, setSessionCookie } from "@/server/auth/session";
import { mergeGuestWishlistIntoUser } from "@/server/services/wishlist.service";

export interface AuthActionState {
  error?: string;
}

// Pre-computed bcrypt hash (cost 12) used when a user does not exist or is inactive
// so login always runs one bcrypt compare and avoids timing-based user enumeration.
const DUMMY_PASSWORD_HASH =
  "$2b$12$C6UzMDM.H6dfI/f/IKcEeO4gG0yB7lP5jM8f5m1wP4rQ2sT6uV8w.";

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid credentials" };
  }

  const email = parsed.data.email.trim().toLowerCase();
  const reqHeaders = await headers();
  const ipHash = hashIp(getClientIpFromHeaders(reqHeaders)) ?? "unknown";

  const [ipEmailLimit, emailLimit] = await Promise.all([
    checkRateLimit({
      key: `rl:login:ip_email:${ipHash}:${email}`,
      limit: 10,
      windowSec: 600,
    }),
    checkRateLimit({
      key: `rl:login:email:${email}`,
      limit: 50,
      windowSec: 600,
    }),
  ]);

  if (!ipEmailLimit.allowed || !emailLimit.allowed) {
    return {
      error: "Too many login attempts. Please try again in a few minutes.",
    };
  }

  const user = await prisma.user.findUnique({ where: { email } });

  const passwordValid = await bcrypt.compare(
    parsed.data.password,
    user?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );
  if (!user || !user.isActive || !passwordValid) {
    return { error: "Invalid email or password" };
  }

  await setSessionCookie({
    sub: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
    sv: user.sessionVersion,
  });

  try {
    await mergeGuestWishlistIntoUser(user.id);
  } catch (err) {
    console.warn("[auth] Failed to merge guest wishlist on login:", err);
  }

  const safeNext = sanitizeNextPath(formData.get("next"));

  if (safeNext) redirect(safeNext);
  redirect(user.role === "ADMIN" || user.role === "STAFF" ? "/admin" : "/");
}

export async function registerAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const email = parsed.data.email.toLowerCase();
  const phone = normalizeBDPhone(parsed.data.phone);
  const reqHeaders = await headers();
  const ipHash = hashIp(getClientIpFromHeaders(reqHeaders)) ?? "unknown";

  const ipLimit = await checkRateLimit({
    key: `rl:register:ip:${ipHash}`,
    limit: 5,
    windowSec: 600,
  });

  if (!ipLimit.allowed) {
    return {
      error:
        "Too many registration attempts. Please try again in a few minutes.",
    };
  }

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { phone }] },
    select: { id: true },
  });

  if (existing) {
    return { error: "An account with this email or phone already exists" };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email,
      phone,
      passwordHash,
      role: "CUSTOMER",
    },
  });

  await setSessionCookie({
    sub: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
    sv: user.sessionVersion,
  });

  try {
    await mergeGuestWishlistIntoUser(user.id);
  } catch (err) {
    console.warn("[auth] Failed to merge guest wishlist on register:", err);
  }

  redirect("/account");
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/login");
}
