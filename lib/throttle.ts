import "server-only";
import { lt, sql } from "drizzle-orm";
import { db, schema } from "./db";

/**
 * Limits on guessing passwords and creating accounts. Counted in the database,
 * so they hold across every server instance.
 */

/** Records a hit in a fixed window. Returns 0 if allowed, otherwise seconds until the window resets. */
async function hit(key: string, limit: number, windowMs: number): Promise<number> {
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowMs);
  const rows = await db
    .insert(schema.rateLimits)
    .values({ key, windowStart: now, count: 1 })
    .onConflictDoUpdate({
      target: schema.rateLimits.key,
      set: {
        count: sql`case when ${schema.rateLimits.windowStart} < ${cutoff} then 1 else ${schema.rateLimits.count} + 1 end`,
        windowStart: sql`case when ${schema.rateLimits.windowStart} < ${cutoff} then ${now} else ${schema.rateLimits.windowStart} end`,
      },
    })
    .returning();
  // Now and then, clear counters nobody has touched for a day.
  if (Math.random() < 0.02) await db.delete(schema.rateLimits).where(lt(schema.rateLimits.windowStart, new Date(now.getTime() - 864e5)));
  const row = rows[0];
  return row.count > limit ? Math.max(1, Math.ceil((row.windowStart.getTime() + windowMs - now.getTime()) / 1000)) : 0;
}

/** Seconds to wait if the limit is already used up, without counting a hit. */
async function peek(key: string, limit: number, windowMs: number): Promise<number> {
  const row = (await db.select().from(schema.rateLimits).where(sql`${schema.rateLimits.key} = ${key}`).limit(1))[0];
  if (!row) return 0;
  const left = row.windowStart.getTime() + windowMs - Date.now();
  return left > 0 && row.count >= limit ? Math.ceil(left / 1000) : 0;
}

const MIN15 = 15 * 60_000;
const HOUR = 60 * 60_000;
// Wrong passwords for one account from one address: 5 per 15 minutes. Counting per
// address means a stranger's wrong guesses don't lock the real owner out.
const pairKey = (ip: string, email: string) => `signin-fail:${email}|${ip}`;
// Wrong passwords for one account from everywhere: 30 an hour, against guessing spread over many addresses.
const emailKey = (email: string) => `signin-fail:${email}`;

const wait = (seconds: number) => `Too many attempts. Try again in ${Math.max(1, Math.ceil(seconds / 60))} minute${seconds > 60 ? "s" : ""}.`;

/** Call before checking a password. Returns an error to show, or null. */
export async function signInAllowed(ip: string, email: string): Promise<string | null> {
  // Sign-in attempts from one address, right or wrong: 20 per 15 minutes.
  const s = (await hit(`signin-ip:${ip}`, 20, MIN15)) || (await peek(pairKey(ip, email), 5, MIN15)) || (await peek(emailKey(email), 30, HOUR));
  return s ? wait(s) : null;
}

export async function signInFailed(ip: string, email: string) {
  await hit(pairKey(ip, email), 5, MIN15);
  await hit(emailKey(email), 30, HOUR);
}

/** New accounts from one address: 5 an hour. */
export async function signUpAllowed(ip: string): Promise<string | null> {
  const s = await hit(`signup-ip:${ip}`, 5, HOUR);
  return s ? wait(s) : null;
}

/** Password changes for one account: 5 per 15 minutes. */
export async function passwordChangeAllowed(userId: string): Promise<string | null> {
  const s = await hit(`pwchange:${userId}`, 5, MIN15);
  return s ? wait(s) : null;
}
