import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPasswordResetUrl,
  generateResetToken,
  getResetTokenExpiry,
  hashResetToken,
  isResetTokenUsable,
  PASSWORD_RESET_TTL_MS,
} from "../src/lib/password-reset";

test("hashes reset tokens deterministically with SHA-256", () => {
  const raw = generateResetToken();
  assert.ok(raw.length >= 32);

  const hash1 = hashResetToken(raw);
  const hash2 = hashResetToken(raw);
  assert.equal(hash1, hash2);
  assert.notEqual(hash1, raw);
  assert.equal(hash1.length, 64);
});

test("enforces 30-minute expiry and single-use reuse checks", () => {
  const now = new Date("2026-12-29T12:00:00.000Z");
  const expiresAt = getResetTokenExpiry(now);
  assert.equal(expiresAt.getTime() - now.getTime(), PASSWORD_RESET_TTL_MS);

  // Fresh unused token is usable
  assert.equal(isResetTokenUsable({ expiresAt, usedAt: null }, now), true);

  // Already-used token cannot be reused
  assert.equal(isResetTokenUsable({ expiresAt, usedAt: now }, now), false);

  // Expired token cannot be used
  const afterExpiry = new Date(now.getTime() + PASSWORD_RESET_TTL_MS + 1);
  assert.equal(
    isResetTokenUsable({ expiresAt, usedAt: null }, afterExpiry),
    false,
  );

  // Missing token is unusable
  assert.equal(isResetTokenUsable(null, now), false);
});

test("builds reset URL strictly from configured app URL", () => {
  const url = buildPasswordResetUrl("abc_123", "https://stylqo.com/some/path");
  assert.equal(url, "https://stylqo.com/reset-password?token=abc_123");

  assert.throws(() => buildPasswordResetUrl("abc_123", ""));
});
