import assert from "node:assert/strict";
import test from "node:test";
import {
  canChangeUserRole,
  canToggleUserActive,
} from "../src/lib/admin-user-rules";

test("prevents an admin from demoting themselves", () => {
  const result = canChangeUserRole({
    actorId: "admin_1",
    targetId: "admin_1",
    targetRole: "ADMIN",
    targetIsActive: true,
    nextRole: "STAFF",
    activeAdminCount: 2,
  });
  assert.equal(result.ok, false);
});

test("prevents demoting the last active admin", () => {
  const result = canChangeUserRole({
    actorId: "admin_2",
    targetId: "admin_1",
    targetRole: "ADMIN",
    targetIsActive: true,
    nextRole: "STAFF",
    activeAdminCount: 1,
  });
  assert.equal(result.ok, false);
});

test("allows demoting an admin when another active admin exists", () => {
  const result = canChangeUserRole({
    actorId: "admin_2",
    targetId: "admin_1",
    targetRole: "ADMIN",
    targetIsActive: true,
    nextRole: "STAFF",
    activeAdminCount: 2,
  });
  assert.deepEqual(result, { ok: true });
});

test("prevents an admin from deactivating themselves", () => {
  const result = canToggleUserActive({
    actorId: "admin_1",
    targetId: "admin_1",
    targetRole: "ADMIN",
    targetIsActive: true,
    nextIsActive: false,
    activeAdminCount: 2,
  });
  assert.equal(result.ok, false);
});

test("prevents deactivating the last active admin", () => {
  const result = canToggleUserActive({
    actorId: "admin_2",
    targetId: "admin_1",
    targetRole: "ADMIN",
    targetIsActive: true,
    nextIsActive: false,
    activeAdminCount: 1,
  });
  assert.equal(result.ok, false);
});

test("allows deactivating a staff user even when only one admin exists", () => {
  const result = canToggleUserActive({
    actorId: "admin_1",
    targetId: "staff_1",
    targetRole: "STAFF",
    targetIsActive: true,
    nextIsActive: false,
    activeAdminCount: 1,
  });
  assert.deepEqual(result, { ok: true });
});
