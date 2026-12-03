import assert from "node:assert/strict";
import { test } from "node:test";
import { RateLimiter, isSearchEngineHost, judgeRequest } from "./bots";

const req = (ua: string | null, lang: string | null = "en-US,en;q=0.9") => ({
  get: (n: string) => (n === "user-agent" ? ua : n === "accept-language" ? lang : null),
});
const CHROME = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";

test("real browsers get through", () => {
  assert.deepEqual(judgeRequest(req(CHROME)), { ok: true, kind: "browser" });
  assert.deepEqual(judgeRequest(req(IPHONE)), { ok: true, kind: "browser" });
});

test("scripting tools, headless browsers and AI crawlers are refused", () => {
  for (const ua of [
    "curl/8.7.1",
    "Wget/1.21",
    "python-requests/2.32.3",
    "Python-urllib/3.12",
    "Scrapy/2.11 (+https://scrapy.org)",
    "Go-http-client/2.0",
    "node",
    "axios/1.7.2",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/131.0.0.0 Safari/537.36",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
    "CCBot/2.0 (https://commoncrawl.org/faq/)",
    "Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)",
    "Mozilla/5.0 (compatible; Google-Extended)",
  ])
    assert.equal(judgeRequest(req(ua)).ok, false, ua);
});

test("a browser name without browser headers is refused", () => {
  assert.equal(judgeRequest(req(CHROME, null)).ok, false);
  assert.equal(judgeRequest(req(CHROME, "*")).ok, false, "Node's fetch default");
  assert.equal(judgeRequest(req(null)).ok, false);
});

test("search engines and link previews are recognised", () => {
  assert.deepEqual(judgeRequest(req("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", null)), { ok: true, kind: "search-engine" });
  assert.deepEqual(judgeRequest(req("LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)", null)), { ok: true, kind: "preview" });
  assert.deepEqual(judgeRequest(req("Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)", null)), { ok: true, kind: "preview" });
});

test("search engine hosts are matched by domain suffix only", () => {
  assert.ok(isSearchEngineHost("crawl-66-249-66-1.googlebot.com"));
  assert.ok(isSearchEngineHost("msnbot-157-55-39-1.search.msn.com."));
  assert.ok(!isSearchEngineHost("googlebot.com.evil.example"));
  assert.ok(!isSearchEngineHost("fakegooglebot.com"));
});

test("rate limiter allows the limit, then says how long to wait", () => {
  const rl = new RateLimiter(3, 60_000);
  const t = 1_000_000;
  assert.equal(rl.hit("a", t), 0);
  assert.equal(rl.hit("a", t + 1), 0);
  assert.equal(rl.hit("a", t + 2), 0);
  assert.equal(rl.hit("a", t + 30_000), 30);
  assert.equal(rl.hit("b", t + 30_000), 0, "other clients are counted separately");
  assert.equal(rl.hit("a", t + 60_000), 0, "a new window starts fresh");
});
