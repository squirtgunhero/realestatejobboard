import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { RateLimiter } from "./bots";
import { _resetKeyCache, decryptBlob, decryptText, encryptBlob, encryptText } from "./crypto";
import { burnPasswordCheck, hashPassword, passwordProblem, verifyPassword } from "./password";
import { safeNext } from "./safe-next";

test("sign-in redirects stay on this site", () => {
  assert.equal(safeNext("/jobs/coo-1?x=1#apply", "/me"), "/jobs/coo-1?x=1#apply");
  for (const bad of ["//evil.com", "/\\evil.com", "/\\/evil.com", "https://evil.com", "evil.com", "/%0d%0aSet-Cookie:x", "javascript:alert(1)", "\t/evil", undefined, 42])
    assert.equal(safeNext(bad, "/me"), bad === "/%0d%0aSet-Cookie:x" ? "/%0d%0aSet-Cookie:x" : "/me", String(bad));
  assert.equal(safeNext("/ok\n", "/me"), "/me");
});

test("weak, long and email-based passwords are refused", () => {
  assert.match(passwordProblem("short")!, /at least 10/);
  assert.match(passwordProblem("password123")!, /too easy/);
  assert.match(passwordProblem("aaaaaaaaaaaa")!, /too easy/);
  assert.match(passwordProblem("x".repeat(129))!, /under 128/);
  assert.match(passwordProblem("dana.ortiz-2024!", "dana.ortiz@example.com")!, /email/);
  assert.equal(passwordProblem("copper lantern harbor", "dana@example.com"), null);
});

test("password hashing round-trips and rejects oversized input", async () => {
  const h = await hashPassword("copper lantern harbor");
  assert.ok(await verifyPassword("copper lantern harbor", h));
  assert.ok(!(await verifyPassword("copper lantern harbo", h)));
  assert.ok(!(await verifyPassword("x".repeat(10_000), h)));
  assert.equal(await burnPasswordCheck("anything"), false);
});

test("resumes are encrypted at rest when a key is set, and still readable", () => {
  const before = process.env.DATA_ENCRYPTION_KEY;
  process.env.DATA_ENCRYPTION_KEY = randomBytes(32).toString("base64");
  _resetKeyCache();
  try {
    const text = "Dana Ortiz, escrow officer, 555-0100";
    const sealed = encryptText(text);
    assert.ok(sealed.startsWith("enc:v1:") && !sealed.includes("Dana"));
    assert.notEqual(encryptText(text), sealed, "a fresh IV each time");
    assert.equal(decryptText(sealed), text);
    assert.equal(encryptText(""), "", "empty stays empty so 'has a resume' queries work");
    assert.equal(decryptText("written before encryption"), "written before encryption");

    const file = Buffer.from("%PDF-1.7 resume bytes");
    const blob = encryptBlob(file);
    assert.ok(!blob.includes(Buffer.from("resume")));
    assert.deepEqual(decryptBlob(blob), file);
    assert.deepEqual(decryptBlob(file), file, "files stored before encryption still read");

    const tampered = Buffer.from(blob);
    tampered[tampered.length - 1] ^= 1;
    assert.throws(() => decryptBlob(tampered), "tampering is detected");

    process.env.DATA_ENCRYPTION_KEY = randomBytes(32).toString("base64");
    _resetKeyCache();
    assert.throws(() => decryptText(sealed), "the wrong key can't read it");
  } finally {
    if (before === undefined) delete process.env.DATA_ENCRYPTION_KEY;
    else process.env.DATA_ENCRYPTION_KEY = before;
    _resetKeyCache();
  }
});

test("peek reports a used-up limit without counting", () => {
  const rl = new RateLimiter(2, 60_000);
  assert.equal(rl.peek("a", 0), 0);
  rl.hit("a", 0);
  rl.hit("a", 1);
  assert.equal(rl.peek("a", 30_000), 30);
  assert.equal(rl.peek("a", 60_000), 0);
});

test("a Word file that unpacks to a huge size is measured before it is opened", async () => {
  const { zipUnpackedSize } = await import("./resume-zip");
  const entry = (size: number) => {
    const b = Buffer.alloc(46);
    b.write("PK\u0001\u0002", 0, "latin1");
    b.writeUInt32LE(size, 24);
    return b;
  };
  assert.equal(zipUnpackedSize(Buffer.concat([entry(1000), entry(4_000_000_000)])), 4_000_001_000);
  assert.equal(zipUnpackedSize(Buffer.from("not a zip")), 0);
});
