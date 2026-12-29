export type ManagedRole = "ADMIN" | "STAFF" | "CUSTOMER";

export type AdminGuardDecision =
  | { ok: true }
  | { ok: false; error: string };

/**
 * Prevents an admin from demoting themselves or removing the last active admin.
 */
export function canChangeUserRole(params: {
  actorId: string;
  targetId: string;
  targetRole: ManagedRole;
  targetIsActive: boolean;
  nextRole: ManagedRole;
  activeAdminCount: number;
}): AdminGuardDecision {
  if (params.actorId === params.targetId && params.nextRole !== "ADMIN") {
    return { ok: false, error: "You cannot demote your own admin account." };
  }

  const removesActiveAdmin =
    params.targetRole === "ADMIN" &&
    params.targetIsActive &&
    params.nextRole !== "ADMIN";

  if (removesActiveAdmin && params.activeAdminCount <= 1) {
    return {
      ok: false,
      error: "Cannot demote the last active admin account.",
    };
  }

  return { ok: true };
}

/**
 * Prevents an admin from deactivating themselves or deactivating the last active admin.
 */
export function canToggleUserActive(params: {
  actorId: string;
  targetId: string;
  targetRole: ManagedRole;
  targetIsActive: boolean;
  nextIsActive: boolean;
  activeAdminCount: number;
}): AdminGuardDecision {
  if (params.actorId === params.targetId && !params.nextIsActive) {
    return {
      ok: false,
      error: "You cannot deactivate your own admin account.",
    };
  }

  const deactivatesActiveAdmin =
    params.targetRole === "ADMIN" &&
    params.targetIsActive &&
    !params.nextIsActive;

  if (deactivatesActiveAdmin && params.activeAdminCount <= 1) {
    return {
      ok: false,
      error: "Cannot deactivate the last active admin account.",
    };
  }

  return { ok: true };
}
