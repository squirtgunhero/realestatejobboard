import { reverse, resolve4, resolve6 } from "node:dns/promises";
import { NextResponse, type NextRequest } from "next/server";
import { RateLimiter, isSearchEngineHost, judgeRequest } from "@/lib/bots";
import { clientIp } from "@/lib/client-ip";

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

const refuse = (status: number, message: string, headers: Record<string, string> = {}) =>
  new NextResponse(message, { status, headers: { "content-type": "text/plain; charset=utf-8", "x-robots-tag": "noindex", ...headers } });

/** A page response with a fresh nonce, so only scripts the server put in the page can run. */
function pass(req: NextRequest) {
  const nonce = Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString("base64");
  const dev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    // React's style={...} props become inline style attributes.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
  // Next.js reads the policy from the request to put the nonce on its own scripts.
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("content-security-policy", csp);
  requestHeaders.set("x-nonce", nonce);
  const res = NextResponse.next({ request: { headers: requestHeaders } });
  res.headers.set("content-security-policy", csp);
  // Asks AI tools not to train on or reuse the content.
  res.headers.set("x-robots-tag", "noai, noimageai");
  return res;
}

export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (process.env.SCRAPER_GUARD === "off" || path === "/robots.txt") return pass(req);

  const verdict = judgeRequest(req.headers);
  const ip = clientIp(req.headers);
  if (!verdict.ok) return refuse(403, "Automated access to MAVERIX Careers isn't allowed.");

  if (verdict.kind === "search-engine") {
    if (!(await isRealSearchEngine(ip))) return refuse(403, "Automated access to MAVERIX Careers isn't allowed.");
  } else if (!path.startsWith("/api/image/")) {
    // Images are members-only already, and one page can show dozens, so they aren't counted.
    const prefetch = req.headers.get("next-router-prefetch") === "1" || /prefetch/i.test(req.headers.get("sec-purpose") ?? "");
    const wait = prefetch ? prefetches.hit(ip) : perMinute.hit(ip) || perHour.hit(ip);
    if (wait) return refuse(429, "Too many requests. Please slow down and try again shortly.", { "retry-after": String(wait) });
  }

  return pass(req);
}

export const config = {
  // Only Next's own assets and the site's few public files skip the guard. Skipping by file
  // extension would let a request to a made-up address like /x.js carry a form action past it.
  matcher: ["/((?!_next/static|_next/image|_next/webpack-hmr|__nextjs|favicon\\.ico$|icon\\.png$|apple-icon\\.png$|og\\.png$).*)"],
};
