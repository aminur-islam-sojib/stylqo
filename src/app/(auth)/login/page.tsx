import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/guards";
import { sanitizeNextPath } from "@/lib/safe-redirect";
import { LoginForm } from "./login-form";

async function LoginFormWithNext({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const [{ next }, user] = await Promise.all([searchParams, getCurrentUser()]);
  const safeNext = sanitizeNextPath(next);

  if (user) {
    if (safeNext) redirect(safeNext);
    redirect(
      user.role === "ADMIN" || user.role === "STAFF" ? "/admin" : "/account",
    );
  }

  return <LoginForm nextPath={safeNext ?? undefined} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-8 shadow-sm">
        <div className="mb-6 text-center">
          <h1 className="font-serif text-3xl tracking-[0.2em] text-espresso">
            STYLQO
          </h1>
          <p className="mt-2 text-sm text-taupe">Sign in to your account</p>
        </div>
        <Suspense
          fallback={
            <div className="h-56 animate-pulse rounded-md bg-secondary/60" />
          }
        >
          <LoginFormWithNext searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
