// src/app/global-error.tsx
"use client";

export default function GlobalError({
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html>
      <body className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
        <div className="max-w-md text-center bg-white p-8 rounded-xl shadow-sm border">
          <h2 className="text-xl font-bold mb-2">Service Temporarily Down</h2>
          <p className="text-gray-600 mb-4">
            We ran into a technical issue loading the store.
          </p>
          <button
            onClick={() => reset()}
            className="px-4 py-2 bg-black text-white rounded-lg text-sm"
          >
            Retry
          </button>
        </div>
      </body>
    </html>
  );
}
