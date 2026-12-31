"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  changeUserRoleAction,
  createStaffUserAction,
  resetStaffPasswordAction,
  toggleUserActiveAction,
} from "@/server/actions/admin-users.actions";

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "ADMIN" | "STAFF" | "CUSTOMER";
  isActive: boolean;
  createdAt: string;
}

export function UsersManager({
  users,
  currentAdminId,
}: {
  users: AdminUserRow[];
  currentAdminId: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"STAFF" | "ADMIN">("STAFF");
  const [password, setPassword] = useState("");

  const [resettingUserId, setResettingUserId] = useState<string | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState("");

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createStaffUserAction({
        name,
        email,
        phone,
        role,
        password,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Could not create user");
        return;
      }
      toast.success("Account created");
      setName("");
      setEmail("");
      setPhone("");
      setRole("STAFF");
      setPassword("");
      router.refresh();
    });
  }

  function handleRoleChange(
    userId: string,
    nextRole: "ADMIN" | "STAFF" | "CUSTOMER",
  ) {
    startTransition(async () => {
      const res = await changeUserRoleAction({ userId, role: nextRole });
      if (!res.ok) {
        toast.error(res.error ?? "Could not update role");
        return;
      }
      toast.success("Role updated");
      router.refresh();
    });
  }

  function handleToggleActive(userId: string, nextIsActive: boolean) {
    startTransition(async () => {
      const res = await toggleUserActiveAction({
        userId,
        isActive: nextIsActive,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Could not update status");
        return;
      }
      toast.success(nextIsActive ? "Account activated" : "Account deactivated");
      router.refresh();
    });
  }

  function handleResetPassword(userId: string) {
    startTransition(async () => {
      const res = await resetStaffPasswordAction({
        userId,
        newPassword: resetPasswordValue,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Could not reset password");
        return;
      }
      toast.success("Password reset. User must sign in again.");
      setResettingUserId(null);
      setResetPasswordValue("");
      router.refresh();
    });
  }

  return (
    <div className="space-y-8">
      {/* Create Staff / Admin */}
      <form
        onSubmit={handleCreate}
        className="space-y-4 rounded-xl border border-border bg-card p-6"
      >
        <h2 className="font-sans text-lg font-semibold text-espresso">
          Create Staff or Admin Account
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="text"
            required
            placeholder="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-md border border-sand bg-white px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
          />
          <input
            type="email"
            required
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-md border border-sand bg-white px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
          />
          <input
            type="tel"
            placeholder="Phone (optional)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="rounded-md border border-sand bg-white px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as "STAFF" | "ADMIN")}
            className="rounded-md border border-sand bg-white px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
          >
            <option value="STAFF">Staff</option>
            <option value="ADMIN">Admin</option>
          </select>
          <input
            type="password"
            required
            minLength={8}
            placeholder="Temporary password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-md border border-sand bg-white px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
          />
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-md bg-espresso px-4 py-2 text-sm font-medium text-ivory transition hover:bg-espresso-soft disabled:opacity-60"
        >
          {isPending ? "Saving..." : "Create Account"}
        </button>
      </form>

      {/* Users Table */}
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-border bg-secondary/50 text-xs font-medium uppercase tracking-wider text-taupe">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {users.map((u) => {
              const isSelf = u.id === currentAdminId;
              return (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-espresso">
                      {u.name}
                      {isSelf ? (
                        <span className="ml-2 rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-taupe">
                          You
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs text-taupe">
                      {u.email}
                      {u.phone ? ` · ${u.phone}` : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Role for ${u.email}`}
                      value={u.role}
                      disabled={isPending || isSelf}
                      onChange={(e) =>
                        handleRoleChange(
                          u.id,
                          e.target.value as "ADMIN" | "STAFF" | "CUSTOMER",
                        )
                      }
                      className="rounded-md border border-sand bg-white px-2.5 py-1 text-xs font-medium text-espresso disabled:opacity-60"
                    >
                      <option value="ADMIN">ADMIN</option>
                      <option value="STAFF">STAFF</option>
                      <option value="CUSTOMER">CUSTOMER</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        u.isActive
                          ? "rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700"
                          : "rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700"
                      }
                    >
                      {u.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={isPending || isSelf}
                        onClick={() => handleToggleActive(u.id, !u.isActive)}
                        className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-espresso transition hover:border-espresso disabled:opacity-50"
                      >
                        {u.isActive ? "Deactivate" : "Activate"}
                      </button>

                      {resettingUserId === u.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <input
                            type="password"
                            minLength={8}
                            placeholder="New password"
                            value={resetPasswordValue}
                            onChange={(e) =>
                              setResetPasswordValue(e.target.value)
                            }
                            className="w-36 rounded-md border border-sand bg-white px-2 py-1 text-xs text-espresso outline-none focus:border-espresso"
                          />
                          <button
                            type="button"
                            disabled={isPending || resetPasswordValue.length < 8}
                            onClick={() => handleResetPassword(u.id)}
                            className="rounded-md bg-espresso px-2.5 py-1 text-xs font-medium text-ivory disabled:opacity-50"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResettingUserId(null);
                              setResetPasswordValue("");
                            }}
                            className="text-xs text-taupe hover:text-espresso"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => {
                            setResettingUserId(u.id);
                            setResetPasswordValue("");
                          }}
                          className="rounded-md border border-border px-2.5 py-1 text-xs font-medium text-taupe transition hover:border-espresso hover:text-espresso disabled:opacity-50"
                        >
                          Reset Password
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
