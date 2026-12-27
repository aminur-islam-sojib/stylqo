import Link from "next/link";

export default function StoreNotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <p className="text-xs font-medium uppercase tracking-[0.25em] text-taupe">
        404
      </p>
      <h1 className="mt-3 font-serif text-4xl font-semibold text-espresso">
        Page not found
      </h1>
      <p className="mt-3 text-sm text-taupe">
        The piece or collection you&apos;re looking for may have moved or is no
        longer available.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link
          href="/shop"
          className="rounded-md bg-espresso px-5 py-2.5 text-sm font-medium text-ivory transition hover:bg-espresso-soft"
        >
          Browse Shop
        </Link>
        <Link
          href="/"
          className="rounded-md border border-border bg-card px-5 py-2.5 text-sm font-medium text-espresso transition hover:border-espresso"
        >
          Back Home
        </Link>
      </div>
    </div>
  );
}
