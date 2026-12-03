import assert from "node:assert/strict";
import { test } from "node:test";
import { linkText, normalizeLink } from "./links";

test("handles become platform links", () => {
  assert.deepEqual(normalizeLink("github", "@rileychen"), { url: "https://github.com/rileychen" });
  assert.deepEqual(normalizeLink("x", "rileychen"), { url: "https://x.com/rileychen" });
});

test("bare domains get https and lose trailing slashes", () => {
  assert.deepEqual(normalizeLink("linkedin", "linkedin.com/in/riley-chen/"), { url: "https://linkedin.com/in/riley-chen" });
  assert.deepEqual(normalizeLink("website", "riley.dev"), { url: "https://riley.dev" });
  assert.deepEqual(normalizeLink("x", "http://twitter.com/riley"), { url: "https://twitter.com/riley" });
});

test("links for the wrong site, or not links at all, are refused", () => {
  assert.ok("error" in normalizeLink("github", "https://gitlab.com/riley"));
  assert.ok("error" in normalizeLink("linkedin", "javascript:alert(1)"));
  assert.ok("error" in normalizeLink("website", "riley"));
  assert.deepEqual(normalizeLink("website", "  "), { url: "" });
});

test("link text shows handles and domains", () => {
  assert.equal(linkText("github", "https://github.com/rileychen"), "rileychen");
  assert.equal(linkText("x", "https://x.com/rileychen"), "@rileychen");
  assert.equal(linkText("website", "https://www.riley.dev"), "riley.dev");
});
