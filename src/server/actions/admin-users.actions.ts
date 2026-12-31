"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/prisma";
import { verifyAdminApi } from "@/server/auth/guards";
import {
  canChangeUserRole,
  canToggleUserActive,
} from "@/lib/admin-user-rules";
import { normalizeBDPhone } from "@/lib/format";
import {
  bdPhoneInputSchema,
  newPasswordSchema,
} from "@/lib/validators/auth.schema";

const createStaffSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  email: z.string().trim().email("Enter a valid email address"),
  phone: bdPhoneInputSchema.optional().or(z.literal("")),
  role: z.enum(["STAFF", "ADMIN"]).default("STAFF"),
  password: newPasswordSchema,
});

const changeRoleSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(["ADMIN", "STAFF", "CUSTOMER"]),
});

const toggleActiveSchema = z.object({
  userId: z.string().min(1),
  isActive: z.boolean(),
});

const resetPasswordSchema = z.object({
  userId: z.string().min(1),
  newPassword: newPasswordSchema,
});

function isUniqueConstraintError(err: unknown): boolean {
  return (
    err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002"
  );
}

class AdminUserError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdminUserError";
  }
}

export async function createStaffUserAction(raw: {
  name: string;
  email: string;
  phone?: string;
  role: "STAFF" | "ADMIN";
  password: string;
}) {
  const admin = await verifyAdminApi();
  if (!admin) return { ok: false, error: "Admin access required" };

  const parsed = createStaffSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid user details",
    };
  }

  const email = parsed.data.email.trim().toLowerCase();
  const phone = parsed.data.phone
    ? normalizeBDPhone(parsed.data.phone)
    : null;
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  try {
    await prisma.user.create({
      data: {
        name: parsed.data.name,
        email,
        phone,
        passwordHash,
        role: parsed.data.role,
        isActive: true,
      },
      select: { id: true },
    });
    revalidatePath("/admin/users");
    return { ok: true };
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      return {
        ok: false,
        error: "An account with this email or phone already exists.",
      };
    }
    return { ok: false, error: "Could not create user." };
  }
}

export async function changeUserRoleAction(raw: {
  userId: string;
  role: "ADMIN" | "STAFF" | "CUSTOMER";
}) {
  const admin = await verifyAdminApi();
  if (!admin) return { ok: false, error: "Admin access required" };

  const parsed = changeRoleSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Invalid role change request." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      // Serialize role/active mutations on admin rows to protect the last active admin invariant
      await tx.$queryRaw`SELECT id FROM "User" WHERE role = 'ADMIN' FOR UPDATE`;

      const target = await tx.user.findUnique({
        where: { id: parsed.data.userId },
        select: { id: true, role: true, isActive: true },
      });
      if (!target) {
        throw new AdminUserError("User not found.");
      }

      const activeAdminCount = await tx.user.count({
        where: { role: "ADMIN", isActive: true },
      });

      const decision = canChangeUserRole({
        actorId: admin.id,
        targetId: target.id,
        targetRole: target.role,
        targetIsActive: target.isActive,
        nextRole: parsed.data.role,
        activeAdminCount,
      });
      if (!decision.ok) {
        throw new AdminUserError(decision.error);
      }

      await tx.user.update({
        where: { id: target.id },
        data: {
          role: parsed.data.role,
          sessionVersion: { increment: 1 },
        },
      });
    });

    revalidatePath("/admin/users");
    return { ok: true };
  } catch (err) {
    if (err instanceof AdminUserError) {
      return { ok: false, error: err.message };
    }
    return { ok: false, error: "Could not update user role." };
  }
}

export async function toggleUserActiveAction(raw: {
  userId: string;
  isActive: boolean;
}) {
  const admin = await verifyAdminApi();
  if (!admin) return { ok: false, error: "Admin access required" };

  const parsed = toggleActiveSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Invalid request." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE role = 'ADMIN' FOR UPDATE`;

      const target = await tx.user.findUnique({
        where: { id: parsed.data.userId },
        select: { id: true, role: true, isActive: true },
      });
      if (!target) {
        throw new AdminUserError("User not found.");
      }

      const activeAdminCount = await tx.user.count({
        where: { role: "ADMIN", isActive: true },
      });

      const decision = canToggleUserActive({
        actorId: admin.id,
        targetId: target.id,
        targetRole: target.role,
        targetIsActive: target.isActive,
        nextIsActive: parsed.data.isActive,
        activeAdminCount,
      });
      if (!decision.ok) {
        throw new AdminUserError(decision.error);
      }

      await tx.user.update({
        where: { id: target.id },
        data: {
          isActive: parsed.data.isActive,
          sessionVersion: { increment: 1 },
        },
      });
    });

    revalidatePath("/admin/users");
    return { ok: true };
  } catch (err) {
    if (err instanceof AdminUserError) {
      return { ok: false, error: err.message };
    }
    return { ok: false, error: "Could not update account status." };
  }
}

export async function resetStaffPasswordAction(raw: {
  userId: string;
  newPassword: string;
}) {
  const admin = await verifyAdminApi();
  if (!admin) return { ok: false, error: "Admin access required" };

  const parsed = resetPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid password.",
    };
  }

  const target = await prisma.user.findUnique({
    where: { id: parsed.data.userId },
    select: { id: true },
  });
  if (!target) {
    return { ok: false, error: "User not found." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
  await prisma.user.update({
    where: { id: target.id },
    data: {
      passwordHash,
      sessionVersion: { increment: 1 },
    },
  });

  revalidatePath("/admin/users");
  return { ok: true };
}
