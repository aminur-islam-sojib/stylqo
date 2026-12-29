import assert from "node:assert/strict";
import test from "node:test";
import {
  isValidProductId,
  MAX_WISHLIST_ITEMS,
  parseGuestWishlistCookie,
  serializeGuestWishlistCookie,
  toggleWishlistId,
} from "../src/lib/wishlist-cookie";

const makeId = (n: number) => `cmprod${String(n).padStart(18, "0")}`;

test("adds and removes product IDs for guests", () => {
  const p1 = makeId(1);
  const p2 = makeId(2);

  const added1 = toggleWishlistId([], p1);
  assert.deepEqual(added1, { ids: [p1], wishlisted: true, limitReached: false });

  const added2 = toggleWishlistId(added1.ids, p2);
  assert.deepEqual(added2, {
    ids: [p2, p1],
    wishlisted: true,
    limitReached: false,
  });

  const removed = toggleWishlistId(added2.ids, p1);
  assert.deepEqual(removed, {
    ids: [p2],
    wishlisted: false,
    limitReached: false,
  });
});

test("round-trips cookie serialization and deduplicates IDs in order", () => {
  const p1 = makeId(1);
  const p2 = makeId(2);
  const serialized = serializeGuestWishlistCookie([p1, p2, p1, p2]);
  assert.deepEqual(parseGuestWishlistCookie(serialized), [p1, p2]);
});

test("rejects tampered, malformed, non-array, and invalid-ID cookie values", () => {
  assert.deepEqual(parseGuestWishlistCookie(undefined), []);
  assert.deepEqual(parseGuestWishlistCookie(""), []);
  assert.deepEqual(parseGuestWishlistCookie("{not-json"), []);
  assert.deepEqual(parseGuestWishlistCookie('{"id":"abc"}'), []);
  assert.deepEqual(parseGuestWishlistCookie("12345"), []);

  const valid = makeId(1);
  const mixed = JSON.stringify([
    valid,
    "<script>alert(1)</script>",
    "short",
    "../etc/passwd",
    123,
    null,
  ]);
  assert.deepEqual(parseGuestWishlistCookie(mixed), [valid]);
  assert.equal(isValidProductId(valid), true);
  assert.equal(isValidProductId("bad-id!"), false);
});

test("enforces the 50-item limit on parse and on toggle", () => {
  const sixtyIds = Array.from({ length: MAX_WISHLIST_ITEMS + 10 }, (_, i) =>
    makeId(i + 1),
  );
  const parsed = parseGuestWishlistCookie(JSON.stringify(sixtyIds));
  assert.equal(parsed.length, MAX_WISHLIST_ITEMS);

  // Adding a 51st distinct item is rejected
  const extraId = makeId(999);
  const blocked = toggleWishlistId(parsed, extraId);
  assert.equal(blocked.limitReached, true);
  assert.equal(blocked.wishlisted, false);
  assert.equal(blocked.ids.length, MAX_WISHLIST_ITEMS);

  // Removing an existing item while at limit still succeeds
  const removed = toggleWishlistId(parsed, parsed[0]);
  assert.equal(removed.limitReached, false);
  assert.equal(removed.wishlisted, false);
  assert.equal(removed.ids.length, MAX_WISHLIST_ITEMS - 1);
});
