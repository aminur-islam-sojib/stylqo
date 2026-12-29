import assert from "node:assert/strict";
import test from "node:test";
import {
  AUTH_SECRET_PLACEHOLDER,
  validateAuthSecret,
} from "../src/lib/auth-config";
import {
  isSessionVersionValid,
  signReceiptTokenWithKey,
  signSessionTokenWithKey,
  verifyReceiptTokenWithKey,
  verifySessionTokenWithKey,
} from "../src/lib/auth-tokens";
import {
  getUtf8ByteLength,
  loginSchema,
  newPasswordSchema,
} from "../src/lib/validators/auth.schema";

const TEST_SECRET = "0123456789abcdef0123456789abcdef0123456789";
const TEST_KEY = new TextEncoder().encode(TEST_SECRET);

test("validateAuthSecret rejects missing, placeholder, and short secrets", () => {
  assert.throws(() => validateAuthSecret(undefined));
  assert.throws(() => validateAuthSecret(""));
  assert.throws(() => validateAuthSecret(AUTH_SECRET_PLACEHOLDER));
  assert.throws(() => validateAuthSecret("too-short-secret"));
  assert.equal(validateAuthSecret(TEST_SECRET), TEST_SECRET);
});

test("newPasswordSchema enforces 8 chars min and 72 UTF-8 bytes max", () => {
  assert.equal(newPasswordSchema.safeParse("1234567").success, false);
  assert.equal(newPasswordSchema.safeParse("12345678").success, true);
  assert.equal(newPasswordSchema.safeParse("a".repeat(72)).success, true);
  assert.equal(newPasswordSchema.safeParse("a".repeat(73)).success, false);

  // Multibyte UTF-8 characters (each Bengali char or emoji is > 1 byte)
  const emojiPassword = "🔑".repeat(19); // 19 chars, 76 bytes
  assert.equal(emojiPassword.length, 38); // UTF-16 code units < 72
  assert.ok(getUtf8ByteLength(emojiPassword) > 72);
  assert.equal(newPasswordSchema.safeParse(emojiPassword).success, false);
});

test("loginSchema does not enforce the new password minimum length", () => {
  assert.equal(
    loginSchema.safeParse({ email: "user@example.com", password: "123" })
      .success,
    true,
  );
  assert.equal(
    loginSchema.safeParse({ email: "user@example.com", password: "" }).success,
    false,
  );
});

test("session and receipt tokens enforce distinct audiences", async () => {
  const sessionToken = await signSessionTokenWithKey(
    {
      sub: "user_123",
      role: "CUSTOMER",
      name: "Test User",
      email: "user@example.com",
      sv: 2,
    },
    TEST_KEY,
  );

  const verifiedSession = await verifySessionTokenWithKey(
    sessionToken,
    TEST_KEY,
  );
  assert.ok(verifiedSession);
  assert.equal(verifiedSession.sub, "user_123");
  assert.equal(verifiedSession.sv, 2);

  // Session token must NOT verify as receipt token
  assert.deepEqual(await verifyReceiptTokenWithKey(sessionToken, TEST_KEY), []);

  const receiptToken = await signReceiptTokenWithKey(["STQ-123456"], TEST_KEY);
  assert.deepEqual(await verifyReceiptTokenWithKey(receiptToken, TEST_KEY), [
    "STQ-123456",
  ]);

  // Receipt token must NOT verify as session token
  assert.equal(await verifySessionTokenWithKey(receiptToken, TEST_KEY), null);
});

test("expired tokens are rejected", async () => {
  const expiredSession = await signSessionTokenWithKey(
    {
      sub: "user_123",
      role: "CUSTOMER",
      name: "Test",
      email: "user@example.com",
      sv: 0,
    },
    TEST_KEY,
    "-1s",
  );
  assert.equal(await verifySessionTokenWithKey(expiredSession, TEST_KEY), null);

  const expiredReceipt = await signReceiptTokenWithKey(
    ["STQ-123456"],
    TEST_KEY,
    "-1s",
  );
  assert.deepEqual(
    await verifyReceiptTokenWithKey(expiredReceipt, TEST_KEY),
    [],
  );
});

test("sessionVersion mismatch invalidates session", () => {
  assert.equal(isSessionVersionValid(0, 0), true);
  assert.equal(isSessionVersionValid(3, 3), true);
  assert.equal(isSessionVersionValid(1, 2), false);
  assert.equal(isSessionVersionValid(undefined, 0), false);
});
