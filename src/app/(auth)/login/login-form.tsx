"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  loginAction,
  type AuthActionState,
} from "@/server/actions/auth.actions";

const initialState: AuthActionState = {};

export function LoginForm({ nextPath }: { nextPath?: string }) {
  const [state, formAction, isPending] = useActionState(
    loginAction,
    initialState,
  );

  const registerHref = nextPath
    ? `/register?next=${encodeURIComponent(nextPath)}`
    : "/register";

  return (
    <form action={formAction} className="space-y-4">
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}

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
          defaultValue={state.values?.email ?? ""}
          placeholder="you@example.com"
          className="w-full rounded-md border border-sand bg-white px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
        />
        {state.fieldErrors?.email ? (
          <p className="text-xs text-red-700">{state.fieldErrors.email}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="password"
            className="text-sm font-medium text-espresso"
          >
            Password
          </label>
          <Link
            href="/forgot-password"
            className="text-xs text-taupe underline-offset-4 hover:text-espresso hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="••••••••"
          className="w-full rounded-md border border-sand bg-white px-3 py-2 text-sm text-espresso outline-none focus:border-espresso"
        />
        {state.fieldErrors?.password ? (
          <p className="text-xs text-red-700">{state.fieldErrors.password}</p>
        ) : null}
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
        {isPending ? "Signing in..." : "Sign in"}
      </button>

      <p className="pt-1 text-center text-xs text-taupe">
        Don&apos;t have an account?{" "}
        <Link
          href={registerHref}
          className="font-medium text-espresso underline underline-offset-4 hover:text-espresso-soft"
        >
          Create one
        </Link>
      </p>
    </form>
  );
}
