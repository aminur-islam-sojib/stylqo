"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/prisma";
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from "@/lib/validators/auth.schema";
import { getClientIpFromHeaders } from "@/lib/client-ip";
import { normalizeBDPhone } from "@/lib/format";
import { checkRateLimit } from "@/lib/rate-limit";
import { sanitizeNextPath } from "@/lib/safe-redirect";
import { hashIp } from "@/server/services/order.service";
import { getCurrentUser } from "@/server/auth/guards";
import { clearSessionCookie, setSessionCookie } from "@/server/auth/session";
import { mergeGuestWishlistIntoUser } from "@/server/services/wishlist.service";

export interface AuthActionState {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string>;
  values?: {
    name?: string;
    email?: string;
    phone?: string;
  };
}

// Pre-computed bcrypt hash (cost 12) used when a user does not exist or is inactive
// so login always runs one bcrypt compare and avoids timing-based user enumeration.
const DUMMY_PASSWORD_HASH =
  "$2b$12$C6UzMDM.H6dfI/f/IKcEeO4gG0yB7lP5jM8f5m1wP4rQ2sT6uV8w.";

function extractFieldErrors(
  issues: readonly { path: PropertyKey[]; message: string }[],
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

function isUniqueConstraintError(err: unknown): boolean {
  return (
    err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002"
  );
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const rawEmail = String(formData.get("email") ?? "").trim();
  const parsed = loginSchema.safeParse({
    email: rawEmail,
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid credentials",
      fieldErrors: extractFieldErrors(parsed.error.issues),
      values: { email: rawEmail },
    };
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
      values: { email: rawEmail },
    };
  }

  const user = await prisma.user.findUnique({ where: { email } });

  const passwordValid = await bcrypt.compare(
    parsed.data.password,
    user?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );
  if (!user || !user.isActive || !passwordValid) {
    return {
      error: "Invalid email or password",
      values: { email: rawEmail },
    };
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
  const rawValues = {
    name: String(formData.get("name") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim(),
  };

  const parsed = registerSchema.safeParse({
    ...rawValues,
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid input",
      fieldErrors: extractFieldErrors(parsed.error.issues),
      values: rawValues,
    };
  }

  const email = parsed.data.email.trim().toLowerCase();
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
      values: rawValues,
    };
  }

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { phone }] },
    select: { id: true },
  });

  if (existing) {
    return {
      error: "An account with this email or phone already exists",
      values: rawValues,
    };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  let user;
  try {
    user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email,
        phone,
        passwordHash,
        role: "CUSTOMER",
      },
    });
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return {
        error: "An account with this email or phone already exists",
        values: rawValues,
      };
    }
    throw err;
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
    console.warn("[auth] Failed to merge guest wishlist on register:", err);
  }

  const safeNext = sanitizeNextPath(formData.get("next"));
  redirect(safeNext ?? "/account");
}

export async function updateProfileAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Please sign in again to update your profile." };
  }

  const rawValues = {
    name: String(formData.get("name") ?? "").trim(),
    phone: String(formData.get("phone") ?? "").trim(),
  };

  const parsed = updateProfileSchema.safeParse(rawValues);
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid profile details",
      fieldErrors: extractFieldErrors(parsed.error.issues),
      values: rawValues,
    };
  }

  const phone = normalizeBDPhone(parsed.data.phone);

  try {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        name: parsed.data.name,
        phone,
      },
    });
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return {
        error: "This phone number is already used by another account.",
        fieldErrors: {
          phone: "This phone number is already used by another account.",
        },
        values: rawValues,
      };
    }
    throw err;
  }

  revalidatePath("/account");
  return {
    success: "Profile updated.",
    values: { name: parsed.data.name, phone },
  };
}

export async function changePasswordAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Please sign in again to change your password." };
  }

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid password details",
      fieldErrors: extractFieldErrors(parsed.error.issues),
    };
  }

  const rate = await checkRateLimit({
    key: `rl:pwchange:user:${user.id}`,
    limit: 5,
    windowSec: 600,
  });
  if (!rate.allowed) {
    return {
      error: "Too many password change attempts. Please try again later.",
    };
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  if (!dbUser) {
    return { error: "Account not found." };
  }

  const currentValid = await bcrypt.compare(
    parsed.data.currentPassword,
    dbUser.passwordHash,
  );
  if (!currentValid) {
    return {
      error: "Current password is incorrect.",
      fieldErrors: { currentPassword: "Current password is incorrect." },
    };
  }

  const nextHash = await bcrypt.hash(parsed.data.newPassword, 12);
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: nextHash,
      sessionVersion: { increment: 1 },
    },
    select: {
      id: true,
      role: true,
      name: true,
      email: true,
      sessionVersion: true,
    },
  });

  // Re-issue cookie for the current device so other devices are signed out
  await setSessionCookie({
    sub: updated.id,
    role: updated.role,
    name: updated.name,
    email: updated.email,
    sv: updated.sessionVersion,
  });

  return {
    success: "Password changed. Other devices have been signed out.",
  };
}

export async function logoutAllDevicesAction(): Promise<void> {
  const user = await getCurrentUser();
  if (user) {
    await prisma.user.update({
      where: { id: user.id },
      data: { sessionVersion: { increment: 1 } },
    });
  }
  await clearSessionCookie();
  redirect("/login");
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/login");
}
