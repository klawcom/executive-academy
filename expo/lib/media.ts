/** Resolves relative API media URLs (`/api/...`) against `EXPO_PUBLIC_LOVABLE_API_URL` for native Image loading. */
export function resolveMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  const base = (process.env.EXPO_PUBLIC_LOVABLE_API_URL || "").replace(/\/+$/, "");
  if (!base) return url;
  return url.startsWith("/") ? `${base}${url}` : `${base}/${url}`;
}
