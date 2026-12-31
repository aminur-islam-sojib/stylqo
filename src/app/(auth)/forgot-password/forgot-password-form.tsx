"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  requestPasswordResetAction,
  type PasswordResetActionState,
} from "@/server/actions/password-reset.actions";

const initialState: PasswordResetActionState = {};

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(
    requestPasswordResetAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="email" className="text-sm font-medium text-espresso">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          className="w-full rounded-md border border-sand bg-white px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
        />
      </div>

      {state.error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}

      {state.success ? (
        <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {state.success}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-md bg-espresso px-4 py-2.5 text-sm font-medium text-ivory transition hover:bg-espresso-soft disabled:opacity-60"
      >
        {isPending ? "Sending link..." : "Send reset link"}
      </button>

      <p className="pt-1 text-center text-xs text-taupe">
        Remembered your password?{" "}
        <Link
          href="/login"
          className="font-medium text-espresso underline underline-offset-4 hover:text-espresso-soft"
        >
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
