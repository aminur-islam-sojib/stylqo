import { LoginForm } from "./login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#FBF7EC] px-4">
      <div className="w-full max-w-sm rounded-xl border border-[#E6DEC8] bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <h1 className="font-serif text-3xl tracking-[0.2em] text-[#2E160A]">
            STYLQO
          </h1>
          <p className="mt-2 text-sm text-[#7A685C]">Sign in to your account</p>
        </div>
        <LoginForm nextPath={next} />
      </div>
    </main>
  );
}
