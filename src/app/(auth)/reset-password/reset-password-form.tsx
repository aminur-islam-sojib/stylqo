"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  resetPasswordAction,
  type PasswordResetActionState,
} from "@/server/actions/password-reset.actions";

const initialState: PasswordResetActionState = {};

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, isPending] = useActionState(
    resetPasswordAction,
    initialState,
  );

  if (state.success) {
    return (
      <div className="space-y-4 text-center">
        <p className="rounded-md bg-emerald-50 px-3 py-3 text-sm text-emerald-800">
          {state.success}
        </p>
        <Link
          href="/login"
          className="inline-flex w-full items-center justify-center rounded-md bg-espresso px-4 py-2.5 text-sm font-medium text-ivory transition hover:bg-espresso-soft"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="token" value={token} />

      <div className="space-y-1.5">
        <label htmlFor="password" className="text-sm font-medium text-espresso">
          New password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          className="w-full rounded-md border border-sand bg-white px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="confirmPassword"
          className="text-sm font-medium text-espresso"
        >
          Confirm new password
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="Re-enter your new password"
          className="w-full rounded-md border border-sand bg-white px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
        />
      </div>

      {state.error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-md bg-espresso px-4 py-2.5 text-sm font-medium text-ivory transition hover:bg-espresso-soft disabled:opacity-60"
      >
        {isPending ? "Resetting password..." : "Reset password"}
      </button>

      <p className="pt-1 text-center text-xs text-taupe">
        <Link
          href="/forgot-password"
          className="font-medium text-espresso underline underline-offset-4 hover:text-espresso-soft"
        >
          Request a new link
        </Link>
      </p>
    </form>
  );
}
