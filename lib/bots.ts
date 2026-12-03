/**
 * Keeping scrapers off the site.
 *
 * Nothing served to a browser can be made impossible to copy, so this raises the cost:
 * tools that name themselves are refused, clients that pretend to be browsers but
 * don't behave like one are refused, and anyone fetching pages faster than a person
 * reads is slowed down. Private data (candidates, resumes, company identities for
 * signed-out visitors) is protected separately, by sign-in.
 */

/** Search engines may index public job pages, so jobs can be found. */
export const SEARCH_ENGINES = ["Googlebot", "Bingbot", "DuckDuckBot", "Applebot", "Slurp", "YandexBot"] as const;

/** Where each search engine's crawlers resolve to, for checking a claimed name against its address. */
export const SEARCH_ENGINE_HOSTS = [".googlebot.com", ".google.com", ".search.msn.com", ".duckduckgo.com", ".applebot.apple.com", ".crawl.yahoo.net", ".yandex.com", ".yandex.ru", ".yandex.net"];

/** Apps that fetch one page to show a preview when a job link is shared. */
export const LINK_PREVIEWS = ["facebookexternalhit", "Twitterbot", "LinkedInBot", "Slackbot", "Discordbot", "WhatsApp", "TelegramBot", "SkypeUriPreview", "redditbot"] as const;

/** Named in robots.txt as well as refused here. */
export const AI_CRAWLERS = [
  "GPTBot", "ChatGPT-User", "OAI-SearchBot", "ClaudeBot", "Claude-Web", "Claude-User", "Claude-SearchBot", "anthropic-ai",
  "CCBot", "Google-Extended", "GoogleOther", "Applebot-Extended", "PerplexityBot", "Perplexity-User", "Bytespider",
  "Amazonbot", "meta-externalagent", "FacebookBot", "cohere-ai", "Diffbot", "ImagesiftBot", "Omgilibot", "YouBot",
  "AI2Bot", "Timpibot", "PetalBot", "Scrapy",
] as const;

/** Scripting libraries, headless browsers, SEO crawlers and download tools. */
const TOOLS = [
  "curl", "wget", "httpie", "python", "aiohttp", "httpx", "scrapy", "go-http-client", "java/", "okhttp", "axios",
  "node-fetch", "undici", "got (", "libwww-perl", "lwp::", "mechanize", "ruby", "php", "guzzle", "rust", "reqwest",
  "headlesschrome", "headless", "phantomjs", "puppeteer", "playwright", "selenium", "webdriver", "electron",
  "httrack", "colly", "apache-httpclient", "postman", "insomnia", "zgrab", "masscan", "nmap", "nikto",
  "semrushbot", "ahrefsbot", "mj12bot", "dotbot", "dataforseobot", "blexbot", "serpstatbot", "screaming frog",
  "spider", "crawler", "scraper", "bot/", "bot;",
];

const lower = (s: readonly string[]) => s.map((x) => x.toLowerCase());
const AI = lower(AI_CRAWLERS);
const SEARCH = lower(SEARCH_ENGINES);
const PREVIEW = lower(LINK_PREVIEWS);

export type Verdict =
  | { ok: true; kind: "browser" | "preview" }
  /** Claims to be a search engine: allowed only once its address checks out. */
  | { ok: true; kind: "search-engine" }
  | { ok: false; reason: string };

/** Decide from the request headers alone. */
export function judgeRequest(headers: { get(name: string): string | null }): Verdict {
  const ua = (headers.get("user-agent") ?? "").trim();
  const l = ua.toLowerCase();
  if (!ua) return { ok: false, reason: "no user agent" };
  if (AI.some((a) => l.includes(a))) return { ok: false, reason: "AI crawler" };
  // AI crawlers can carry a search engine's name ("Google-Extended"), so they're checked first.
  if (SEARCH.some((s) => l.includes(s))) return { ok: true, kind: "search-engine" };
  if (PREVIEW.some((p) => l.includes(p))) return { ok: true, kind: "preview" };
  if (l === "node" || TOOLS.some((t) => l.includes(t))) return { ok: false, reason: "automated tool" };
  if (!l.startsWith("mozilla/")) return { ok: false, reason: "not a browser" };
  // Every real browser sends Accept-Language; most scripts that fake a browser's name don't.
  // (Node's fetch sends "*", which no browser does.)
  const lang = headers.get("accept-language")?.trim();
  if (!lang || lang === "*") return { ok: false, reason: "missing browser headers" };
  return { ok: true, kind: "browser" };
}

export const isSearchEngineHost = (host: string) => SEARCH_ENGINE_HOSTS.some((h) => host.toLowerCase().replace(/\.$/, "").endsWith(h));

/**
 * Counts requests per client in fixed windows. Kept in memory, so it covers one
 * server process; behind several instances, add the host's firewall rate limits too.
 */
export class RateLimiter {
  private hits = new Map<string, { start: number; count: number }>();
  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
  ) {}

  /** Records a hit. Returns 0 if allowed, otherwise seconds until the window resets. */
  hit(key: string, now = Date.now()): number {
    if (this.hits.size > 50_000) this.sweep(now);
    const h = this.hits.get(key);
    if (!h || now - h.start >= this.windowMs) {
      this.hits.set(key, { start: now, count: 1 });
      return 0;
    }
    h.count++;
    return h.count > this.limit ? Math.ceil((h.start + this.windowMs - now) / 1000) : 0;
  }

  /** Seconds to wait if the limit is already used up, without counting a hit. */
  peek(key: string, now = Date.now()): number {
    const h = this.hits.get(key);
    if (!h || now - h.start >= this.windowMs || h.count < this.limit) return 0;
    return Math.ceil((h.start + this.windowMs - now) / 1000);
  }

  private sweep(now: number) {
    for (const [k, h] of this.hits) if (now - h.start >= this.windowMs) this.hits.delete(k);
  }
}
