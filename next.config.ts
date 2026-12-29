import type { NextConfig } from "next";

function getStorageOrigin(): string | null {
  const endpoint = process.env.S3_ENDPOINT;
  if (!endpoint) return null;
  try {
    return new URL(endpoint).origin;
  } catch {
    return null;
  }
}

function buildStaticCsp(): string {
  const isDev = process.env.NODE_ENV === "development";
  const storageOrigin = getStorageOrigin();
  const bucket = process.env.S3_BUCKET;

  const connectSources = ["'self'"];
  const imgSources = ["'self'", "data:", "blob:"];

  if (storageOrigin) {
    connectSources.push(storageOrigin);
    imgSources.push(storageOrigin);
    // Support virtual-hosted-style S3/R2 buckets (<bucket>.<endpoint-host>)
    if (bucket) {
      try {
        const url = new URL(storageOrigin);
        const virtualHostOrigin = `${url.protocol}//${bucket}.${url.host}`;
        connectSources.push(virtualHostOrigin);
        imgSources.push(virtualHostOrigin);
      } catch {
        // Ignore malformed S3_ENDPOINT
      }
    }
  }

  const directives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imgSources.join(" ")}`,
    "font-src 'self' data:",
    `connect-src ${connectSources.join(" ")}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];

  return directives.join("; ");
}

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Uncomment when deploying as a Docker container on a VPS:
  // output: "standalone",
  images: {
    unoptimized: process.env.NODE_ENV === "development",
  },
  async headers() {
    const isProd = process.env.NODE_ENV === "production";
    const securityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      // Started in Report-Only mode so we can verify zero violations before enforcing
      {
        key: "Content-Security-Policy-Report-Only",
        value: buildStaticCsp(),
      },
      ...(isProd
        ? [
            {
              key: "Strict-Transport-Security",
              value: "max-age=63072000; includeSubDomains; preload",
            },
          ]
        : []),
    ];

    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
