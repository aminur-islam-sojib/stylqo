"use server";

import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/server/db/prisma";
import { getClientIpFromHeaders } from "@/lib/client-ip";
import {
  buildPasswordResetUrl,
  generateResetToken,
  getResetTokenExpiry,
  hashResetToken,
} from "@/lib/password-reset";
import { checkRateLimit } from "@/lib/rate-limit";
import { newPasswordSchema } from "@/lib/validators/auth.schema";
import { sendPasswordResetEmail } from "@/server/adapters/mailer.adapter";
import { hashIp } from "@/server/services/order.service";

export interface PasswordResetActionState {
  error?: string;
  success?: string;
}

const forgotSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

const resetSchema = z
  .object({
    token: z.string().trim().min(16, "Invalid or expired reset link"),
    password: newPasswordSchema,
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

const GENERIC_SUCCESS_MESSAGE =
  "If an account exists for that email, we've sent a password reset link. It expires in 30 minutes.";

export async function requestPasswordResetAction(
  _prevState: PasswordResetActionState,
  formData: FormData,
): Promise<PasswordResetActionState> {
  const parsed = forgotSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Enter a valid email address",
    };
  }

  const email = parsed.data.email.trim().toLowerCase();
  const reqHeaders = await headers();
  const ipHash = hashIp(getClientIpFromHeaders(reqHeaders)) ?? "unknown";

  const [ipRate, emailRate] = await Promise.all([
    checkRateLimit({
      key: `rl:forgot:ip:${ipHash}`,
      limit: 5,
      windowSec: 900, // 5 / 15 min per IP
    }),
    checkRateLimit({
      key: `rl:forgot:email:${email}`,
      limit: 3,
      windowSec: 900, // 3 / 15 min per email
    }),
  ]);

  if (!ipRate.allowed || !emailRate.allowed) {
    return {
      error: "Too many reset requests. Please try again in a few minutes.",
    };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, isActive: true },
  });

  if (user && user.isActive) {
    const rawToken = generateResetToken();
    const tokenHash = hashResetToken(rawToken);
    const expiresAt = getResetTokenExpiry();
    const resetUrl = buildPasswordResetUrl(rawToken);

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    try {
      await sendPasswordResetEmail({ to: user.email, resetUrl });
    } catch (err) {
      console.error("[password-reset] Failed to send reset email:", err);
    }
  }

  // Always return the exact same message whether or not the account exists
  return { success: GENERIC_SUCCESS_MESSAGE };
}

export async function resetPasswordAction(
  _prevState: PasswordResetActionState,
  formData: FormData,
): Promise<PasswordResetActionState> {
  const parsed = resetSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid password reset input",
    };
  }

  const reqHeaders = await headers();
  const ipHash = hashIp(getClientIpFromHeaders(reqHeaders)) ?? "unknown";
  const resetRate = await checkRateLimit({
    key: `rl:reset:ip:${ipHash}`,
    limit: 10,
    windowSec: 900, // 10 / 15 min per IP
  });
  if (!resetRate.allowed) {
    return {
      error: "Too many password reset attempts. Please try again in a few minutes.",
    };
  }

  const tokenHash = hashResetToken(parsed.data.token);
  const now = new Date();
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  const consumed = await prisma.$transaction(async (tx) => {
    const tokenRow = await tx.passwordResetToken.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true },
    });
    if (!tokenRow) return false;

    // Atomically consume single-use token only if unused and unexpired
    const claimed = await tx.passwordResetToken.updateMany({
      where: {
        id: tokenRow.id,
        usedAt: null,
        expiresAt: { gt: now },
      },
      data: { usedAt: now },
    });
    if (claimed.count === 0) return false;

    // Invalidate any other outstanding reset tokens for this user
    await tx.passwordResetToken.updateMany({
      where: {
        userId: tokenRow.userId,
        id: { not: tokenRow.id },
        usedAt: null,
      },
      data: { usedAt: now },
    });

    // Update password and revoke all existing sessions
    await tx.user.update({
      where: { id: tokenRow.userId },
      data: {
        passwordHash,
        sessionVersion: { increment: 1 },
      },
    });

    return true;
  });

  if (!consumed) {
    return {
      error: "This reset link is invalid or has expired. Please request a new one.",
    };
  }

  return {
    success: "Your password has been reset. You can now sign in.",
  };
}
