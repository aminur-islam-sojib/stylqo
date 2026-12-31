export const AUTH_SECRET_PLACEHOLDER = "paste-your-generated-secret-here";
export const AUTH_SECRET_MIN_LENGTH = 32;

export const JWT_ISSUER = "stylqo";
export const SESSION_AUDIENCE = "stylqo:session";
export const ORDER_RECEIPT_AUDIENCE = "stylqo:order-receipt";

export function validateAuthSecret(secret: string | undefined): string {
  const trimmed = secret?.trim() ?? "";
  if (!trimmed || trimmed === AUTH_SECRET_PLACEHOLDER) {
    throw new Error(
      "AUTH_SECRET must be set to a strong random value (not the .env.example placeholder)",
    );
  }
  if (trimmed.length < AUTH_SECRET_MIN_LENGTH) {
    throw new Error(
      `AUTH_SECRET must be at least ${AUTH_SECRET_MIN_LENGTH} characters long`,
    );
  }
  return trimmed;
}

export function getAuthSecret(): string {
  return validateAuthSecret(process.env.AUTH_SECRET);
}

export function getAuthSecretKey(): Uint8Array {
  return new TextEncoder().encode(getAuthSecret());
}
