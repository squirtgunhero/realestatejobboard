import { reverse, resolve4, resolve6 } from "node:dns/promises";
import { NextResponse, type NextRequest } from "next/server";
import { RateLimiter, isSearchEngineHost, judgeRequest } from "@/lib/bots";

/*
 * Runs before every page, API and server-action request (not static files).
 * See lib/bots.ts for what this can and can't stop.
 */

const num = (v: string | undefined, d: number) => (v && Number(v) > 0 ? Number(v) : d);
// A person reading job pages makes a few requests a minute. Link prefetches are
// counted apart so a page full of job links doesn't use up the allowance.
const perMinute = new RateLimiter(num(process.env.RATE_LIMIT_PER_MINUTE, 60), 60_000);
const perHour = new RateLimiter(num(process.env.RATE_LIMIT_PER_HOUR, 900), 3_600_000);
const prefetches = new RateLimiter(num(process.env.RATE_LIMIT_PREFETCH_PER_MINUTE, 400), 60_000);

/** Search engine claims checked by reverse then forward DNS, remembered for a day. */
const verified = new Map<string, { ok: boolean; at: number }>();
async function isRealSearchEngine(ip: string): Promise<boolean> {
  const seen = verified.get(ip);
  if (seen && Date.now() - seen.at < 86_400_000) return seen.ok;
  let ok = false;
  try {
    for (const host of (await reverse(ip)).filter(isSearchEngineHost)) {
      const back = await (ip.includes(":") ? resolve6(host) : resolve4(host));
      if (back.includes(ip)) ok = true;
    }
  } catch {
    ok = false;
  }
  if (verified.size > 10_000) verified.clear();
  verified.set(ip, { ok, at: Date.now() });
  return ok;
}

/**
 * The visitor's address, as set by the host in front of the app. The client can
 * write its own X-Forwarded-For, so only the last entry (added by the nearest
 * proxy; Vercel overwrites the header entirely) is trusted. Hosts with their own
 * header, such as Cloudflare's cf-connecting-ip, name it in CLIENT_IP_HEADER.
 * Run behind a proxy in production: Next.js alone passes the client's header through.
 */
function clientIp(req: NextRequest) {
  const own = process.env.CLIENT_IP_HEADER && req.headers.get(process.env.CLIENT_IP_HEADER);
  if (own) return own.trim();
  const hops = req.headers.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean);
  return hops?.at(-1) || "unknown";
}

const refuse = (status: number, message: string, headers: Record<string, string> = {}) =>
  new NextResponse(message, { status, headers: { "content-type": "text/plain; charset=utf-8", "x-robots-tag": "noindex", ...headers } });

export async function proxy(req: NextRequest) {
  if (process.env.SCRAPER_GUARD === "off") return NextResponse.next();
  const path = req.nextUrl.pathname;
  if (path === "/robots.txt") return NextResponse.next();

  const verdict = judgeRequest(req.headers);
  const ip = clientIp(req);
  if (!verdict.ok) return refuse(403, "Automated access to MAVERIX Careers isn't allowed.");

  if (verdict.kind === "search-engine") {
    if (!(await isRealSearchEngine(ip))) return refuse(403, "Automated access to MAVERIX Careers isn't allowed.");
  } else if (!path.startsWith("/api/image/")) {
    // Images are members-only already, and one page can show dozens, so they aren't counted.
    const prefetch = req.headers.get("next-router-prefetch") === "1" || /prefetch/i.test(req.headers.get("sec-purpose") ?? "");
    const wait = prefetch ? prefetches.hit(ip) : perMinute.hit(ip) || perHour.hit(ip);
    if (wait) return refuse(429, "Too many requests. Please slow down and try again shortly.", { "retry-after": String(wait) });
  }

  const res = NextResponse.next();
  // Asks AI tools not to train on or reuse the content.
  res.headers.set("x-robots-tag", "noai, noimageai");
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|_next/webpack-hmr|__nextjs|favicon.ico|icon|apple-icon|.*\\.(?:png|jpg|jpeg|webp|svg|ico|woff2?|css|js)$).*)"],
};
