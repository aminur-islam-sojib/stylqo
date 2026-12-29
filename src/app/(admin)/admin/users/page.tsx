import { prisma } from "@/server/db/prisma";
import { requireAdmin } from "@/server/auth/guards";
import { UsersManager } from "@/components/admin/Users/users-manager";

export const instant = false;

export default async function AdminUsersPage() {
  const admin = await requireAdmin();

  const users = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-sans text-3xl font-semibold text-espresso">
          Users & Staff
        </h1>
        <p className="text-sm text-taupe">
          Create staff accounts, manage roles, activate or deactivate access,
          and reset passwords.
        </p>
      </div>

      <UsersManager
        currentAdminId={admin.id}
        users={users.map((u) => ({
          ...u,
          createdAt: u.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
