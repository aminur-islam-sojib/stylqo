export function formatBDT(amount: number): string {
  return `৳${amount.toLocaleString("en-BD")}`;
}

/**
 * Accepts 017XXXXXXXX, +88017XXXXXXXX, or 88017XXXXXXXX and normalizes to 01XXXXXXXXX
 */
export function normalizeBDPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("880") && digits.length === 13) {
    return digits.slice(2);
  }
  return digits;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function getMediaUrl(objectKey: string | null | undefined): string {
  if (!objectKey) return "/brand/placeholder.svg";
  return `/api/media?key=${encodeURIComponent(objectKey)}`;
}
