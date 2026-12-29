import assert from "node:assert/strict";
import test from "node:test";
import { sanitizeNextPath } from "../src/lib/safe-redirect";

test("allows valid same-origin relative paths with query and hash", () => {
  assert.equal(sanitizeNextPath("/admin"), "/admin");
  assert.equal(
    sanitizeNextPath("/admin/orders?status=CONFIRMED#top"),
    "/admin/orders?status=CONFIRMED#top",
  );
  assert.equal(sanitizeNextPath("/account"), "/account");
});

test("rejects protocol-relative and absolute URLs", () => {
  assert.equal(sanitizeNextPath("//evil.com"), null);
  assert.equal(sanitizeNextPath("//evil.com/path"), null);
  assert.equal(sanitizeNextPath("https://evil.com/admin"), null);
  assert.equal(sanitizeNextPath("javascript:alert(1)"), null);
});

test("rejects backslashes and control characters", () => {
  assert.equal(sanitizeNextPath("/\\evil.com"), null);
  assert.equal(sanitizeNextPath("/admin\\@evil.com"), null);
  assert.equal(sanitizeNextPath("/admin\r\nSet-Cookie: a=b"), null);
  assert.equal(sanitizeNextPath("/admin\t/evil"), null);
  assert.equal(sanitizeNextPath("/admin\0"), null);
});

test("rejects non-string or empty values", () => {
  assert.equal(sanitizeNextPath(null), null);
  assert.equal(sanitizeNextPath(undefined), null);
  assert.equal(sanitizeNextPath(""), null);
  assert.equal(sanitizeNextPath("admin"), null);
});
