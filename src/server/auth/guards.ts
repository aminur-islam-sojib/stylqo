import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import { isSessionVersionValid } from "@/lib/auth-tokens";
import { sanitizeNextPath } from "@/lib/safe-redirect";
import { getSession } from "@/server/auth/session";
import type { UserRole } from "@/generated/prisma/client";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
}

export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const session = await getSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      sessionVersion: true,
    },
  });

  if (
    !user ||
    !user.isActive ||
    !isSessionVersionValid(session.sv, user.sessionVersion)
  ) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
});

/** For account pages like /account */
export async function requireUser(nextPath?: string): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    const safeNext = sanitizeNextPath(nextPath);
    redirect(safeNext ? `/login?next=${encodeURIComponent(safeNext)}` : "/login");
  }
  return user;
}

/** For /admin routes accessible by both ADMIN and STAFF */
export async function requireStaff(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "ADMIN" && user.role !== "STAFF") {
    redirect("/");
  }
  return user;
}

/** For sensitive actions (settings, coupons, staff management) */
export async function requireAdmin(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "ADMIN") {
    redirect("/admin");
  }
  return user;
}

/** For Route Handlers / Server Actions (returns null if not ADMIN or STAFF) */
export async function verifyStaffApi(): Promise<AuthUser | null> {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "STAFF")) return null;
  return user;
}

/** For ADMIN-only Route Handlers / Server Actions */
export async function verifyAdminApi(): Promise<AuthUser | null> {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return null;
  return user;
}
