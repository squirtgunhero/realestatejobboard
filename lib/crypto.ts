/**
 * Encryption at rest for the most sensitive data: resumes (the original file and
 * the text read from it). A copy of the database alone doesn't reveal them.
 *
 * AES-256-GCM with a fresh random IV per value. The key comes from
 * DATA_ENCRYPTION_KEY (32 bytes, base64; make one with `npm run key`) and is
 * required in production. Values written before a key was set are stored plain
 * and still read; they are encrypted the next time they're saved.
 */
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const TEXT_PREFIX = "enc:v1:";
const BLOB_MAGIC = Buffer.from("MVXENC1");

let cached: Buffer | null | undefined;
function key(): Buffer | null {
  if (cached !== undefined) return cached;
  const raw = process.env.DATA_ENCRYPTION_KEY;
  if (!raw) {
    if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build")
      throw new Error("DATA_ENCRYPTION_KEY is not set. Resumes can't be stored unencrypted in production.");
    return (cached = null);
  }
  const k = Buffer.from(raw, "base64");
  if (k.length !== 32) throw new Error("DATA_ENCRYPTION_KEY must be 32 bytes, base64 encoded. Make one with `npm run key`.");
  return (cached = k);
}

function seal(plain: Buffer, k: Buffer): Buffer {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", k, iv);
  const body = Buffer.concat([c.update(plain), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]);
}

function open(sealed: Buffer, k: Buffer): Buffer {
  const d = createDecipheriv("aes-256-gcm", k, sealed.subarray(0, 12));
  d.setAuthTag(sealed.subarray(12, 28));
  return Buffer.concat([d.update(sealed.subarray(28)), d.final()]);
}

function needKey(): Buffer {
  const k = key();
  if (!k) throw new Error("This value is encrypted, but DATA_ENCRYPTION_KEY is not set.");
  return k;
}

/** Empty text stays empty, so "has a resume" checks still work in queries. */
export function encryptText(plain: string): string {
  const k = key();
  if (!k || plain === "") return plain;
  return TEXT_PREFIX + seal(Buffer.from(plain, "utf8"), k).toString("base64");
}

export function decryptText(stored: string): string {
  if (!stored.startsWith(TEXT_PREFIX)) return stored;
  return open(Buffer.from(stored.slice(TEXT_PREFIX.length), "base64"), needKey()).toString("utf8");
}

export function encryptBlob(plain: Buffer): Buffer {
  const k = key();
  return k ? Buffer.concat([BLOB_MAGIC, seal(plain, k)]) : plain;
}

export function decryptBlob(stored: Buffer): Buffer {
  if (stored.length < BLOB_MAGIC.length || !stored.subarray(0, BLOB_MAGIC.length).equals(BLOB_MAGIC)) return stored;
  return open(stored.subarray(BLOB_MAGIC.length), needKey());
}

/** For tests. */
export function _resetKeyCache() {
  cached = undefined;
}
