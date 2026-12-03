/**
 * Where to send someone after signing in. Only paths on this site are allowed:
 * "//evil.com", "/\evil.com" (browsers read the backslash as a slash) and
 * "https://evil.com" all fall back, so a crafted link can't redirect off-site.
 */
export function safeNext(next: unknown, fallback: string): string {
  if (typeof next !== "string" || next.length > 500) return fallback;
  if (!next.startsWith("/") || /[\\\u0000-\u001f]/.test(next)) return fallback;
  try {
    const base = "https://maverix.invalid";
    const url = new URL(next, base);
    if (url.origin !== base) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
