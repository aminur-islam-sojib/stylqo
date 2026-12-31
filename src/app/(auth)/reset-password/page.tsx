import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = {
  title: "Reset Password",
  robots: { index: false, follow: false },
};

async function ResetPasswordLoader({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  if (!token) {
    return (
      <div className="space-y-4 text-center">
        <p className="rounded-md bg-red-50 px-3 py-3 text-sm text-red-700">
          Missing or invalid reset link.
        </p>
        <Link
          href="/forgot-password"
          className="inline-flex w-full items-center justify-center rounded-md bg-espresso px-4 py-2.5 text-sm font-medium text-ivory transition hover:bg-espresso-soft"
        >
          Request a new link
        </Link>
      </div>
    );
  }

  return <ResetPasswordForm token={token} />;
}

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-8 shadow-sm">
        <div className="mb-6 text-center">
          <h1 className="font-serif text-3xl tracking-[0.2em] text-espresso">
            STYLQO
          </h1>
          <p className="mt-2 text-sm text-taupe">Choose a new password</p>
        </div>
        <Suspense
          fallback={
            <div className="h-56 animate-pulse rounded-md bg-secondary/60" />
          }
        >
          <ResetPasswordLoader searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
