import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, lt, ne } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db, schema } from "./db";
import type { User } from "./db/schema";
import { first } from "@/lib/db/first";

export { burnPasswordCheck, hashPassword, passwordProblem, verifyPassword } from "./password";

// In production the __Host- prefix makes browsers accept the cookie only over HTTPS,
// only from this exact host, and only for the whole site, so subdomains can't plant one.
const SECURE = process.env.NODE_ENV === "production";
const COOKIE = SECURE ? "__Host-mvx_session" : "mvx_session";
const SESSION_DAYS = 14;

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 864e5);
  // Clear this person's expired sessions while we're here.
  await db.delete(schema.sessions).where(and(eq(schema.sessions.userId, userId), lt(schema.sessions.expiresAt, new Date())));
  await db.insert(schema.sessions).values({ id: sha256(token), userId, expiresAt });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: SECURE,
    path: "/",
    expires: expiresAt,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.delete(schema.sessions).where(eq(schema.sessions.id, sha256(token)));
  jar.delete(COOKIE);
}

/** Signs this person out everywhere except the browser making the request. */
export async function endOtherSessions(userId: string) {
  const token = (await cookies()).get(COOKIE)?.value;
  const where = token ? and(eq(schema.sessions.userId, userId), ne(schema.sessions.id, sha256(token))) : eq(schema.sessions.userId, userId);
  await db.delete(schema.sessions).where(where);
}

export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const row = await db
    .select({ user: schema.users, expiresAt: schema.sessions.expiresAt })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(eq(schema.sessions.id, sha256(token)))
    .limit(1).then(first);
  if (!row || row.expiresAt.getTime() < Date.now()) return null;
  return row.user;
});

export async function requireUser(role?: User["role"], next?: string): Promise<User> {
  const user = await currentUser();
  if (!user) redirect(`/signin${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  if (role === "admin" && user.role !== "admin") redirect(user.role === "employer" ? "/employer" : "/me");
  if (role && user.role !== role && user.role !== "admin") redirect(user.role === "employer" ? "/employer" : "/me");
  return user;
}
