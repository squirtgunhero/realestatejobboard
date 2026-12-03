import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  if (password.length > MAX_PASSWORD) return false;
  const [algo, saltB64, keyB64] = stored.split("$");
  if (algo !== "scrypt" || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, "base64");
  const actual = await scrypt(password, Buffer.from(saltB64, "base64"), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Hashed against when an email has no account, so the reply takes as long as a real check. */
const DUMMY = `scrypt$${Buffer.alloc(16).toString("base64")}$${Buffer.alloc(64).toString("base64")}`;
export const burnPasswordCheck = (password: string) => verifyPassword(password, DUMMY);

export const MIN_PASSWORD = 10;
export const MAX_PASSWORD = 128;

const COMMON = new Set([
  "password", "password1", "password12", "password123", "password1234", "passw0rd", "1234567890", "12345678910",
  "0123456789", "qwertyuiop", "qwerty1234", "qwerty12345", "1q2w3e4r5t", "iloveyou12", "letmein123", "welcome123",
  "abc1234567", "admin12345", "changeme12", "realestate", "realestate1", "realtor123", "maverix123", "1111111111",
  "aaaaaaaaaa", "football12", "baseball12", "sunshine12", "princess12", "trustno1234",
]);

/** Why a new password isn't acceptable, or null if it is. */
export function passwordProblem(password: string, email = ""): string | null {
  if (password.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters for your password.`;
  if (password.length > MAX_PASSWORD) return `Keep your password under ${MAX_PASSWORD} characters.`;
  const p = password.toLowerCase();
  if (COMMON.has(p) || /^(.)\1+$/.test(p)) return "That password is too easy to guess. Try a short phrase of a few words.";
  const local = email.toLowerCase().split("@")[0];
  if (local.length >= 4 && p.includes(local)) return "Don't use your email address in your password.";
  return null;
}
