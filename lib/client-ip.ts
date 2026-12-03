/**
 * The visitor's address, as set by the host in front of the app. The client can
 * write its own X-Forwarded-For, so only the last entry (added by the nearest
 * proxy; Vercel overwrites the header entirely) is trusted. Hosts with their own
 * header, such as Cloudflare's cf-connecting-ip, name it in CLIENT_IP_HEADER.
 * Run behind a proxy in production: Next.js alone passes the client's header through.
 */
export function clientIp(headers: { get(name: string): string | null }): string {
  const own = process.env.CLIENT_IP_HEADER && headers.get(process.env.CLIENT_IP_HEADER);
  if (own) return own.trim();
  const hops = headers.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean);
  return hops?.at(-1) || "unknown";
}
