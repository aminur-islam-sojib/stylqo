const SENTINEL_ORIGIN = "http://local.invalid";
const CONTROL_CHAR_REGEX = /[\x00-\x1f\x7f]/;

/**
 * Validates a post-login `next` redirect target so only safe, same-origin
 * relative paths are allowed. Rejects protocol-relative URLs (`//`),
 * backslashes (`\`), control characters, and cross-origin resolutions.
 */
export function sanitizeNextPath(rawNext: unknown): string | null {
  if (typeof rawNext !== "string") return null;
  if (!rawNext.startsWith("/") || rawNext.startsWith("//")) return null;
  if (rawNext.includes("\\") || CONTROL_CHAR_REGEX.test(rawNext)) return null;

  try {
    const resolved = new URL(rawNext, SENTINEL_ORIGIN);
    if (resolved.origin !== SENTINEL_ORIGIN) return null;
    if (!resolved.pathname.startsWith("/")) return null;
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return null;
  }
}
