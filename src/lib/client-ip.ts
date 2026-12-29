/**
 * Single helper for extracting the client IP across Route Handlers and Server Actions.
 *
 * Deployment contract:
 * - Vercel: Vercel's edge sets/sanitizes `x-forwarded-for` (first entry is client IP).
 * - VPS with Nginx: Nginx MUST overwrite `proxy_set_header X-Forwarded-For $remote_addr;`
 *   so clients cannot spoof the header.
 */
export function getClientIpFromHeaders(headers: Headers): string | null {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = headers.get("x-real-ip")?.trim();
  return realIp || null;
}

export function getClientIp(req: Request): string | null {
  return getClientIpFromHeaders(req.headers);
}
