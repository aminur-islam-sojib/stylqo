import crypto from "crypto";

export const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000; // 30 minutes

export function generateResetToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function hashResetToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function getResetTokenExpiry(now: Date = new Date()): Date {
  return new Date(now.getTime() + PASSWORD_RESET_TTL_MS);
}

export function isResetTokenUsable(
  token: { expiresAt: Date; usedAt: Date | null } | null,
  now: Date = new Date(),
): boolean {
  if (!token) return false;
  if (token.usedAt !== null) return false;
  return token.expiresAt.getTime() > now.getTime();
}

/**
 * Builds an absolute password reset URL from the configured app URL,
 * never from the incoming request Host header.
 */
export function buildPasswordResetUrl(
  rawToken: string,
  configuredAppUrl?: string,
): string {
  const base =
    configuredAppUrl?.trim() ||
    process.env.APP_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (!base) {
    throw new Error(
      "APP_URL (or NEXT_PUBLIC_SITE_URL) must be configured to build password reset links",
    );
  }

  const origin = new URL(base).origin;
  return `${origin}/reset-password?token=${encodeURIComponent(rawToken)}`;
}
