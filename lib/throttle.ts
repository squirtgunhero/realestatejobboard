import "server-only";
import { RateLimiter } from "./bots";

/**
 * Limits on guessing passwords and creating accounts. In memory, per server
 * process, like the page limits in proxy.ts.
 */

// Wrong passwords for one account: 5 per 15 minutes, then it waits.
const failuresPerEmail = new RateLimiter(5, 15 * 60_000);
// Sign-in attempts from one address, right or wrong: 20 per 15 minutes.
const attemptsPerIp = new RateLimiter(20, 15 * 60_000);
// New accounts from one address: 5 an hour.
const signupsPerIp = new RateLimiter(5, 60 * 60_000);

const wait = (seconds: number) => `Too many attempts. Try again in ${Math.max(1, Math.ceil(seconds / 60))} minute${seconds > 60 ? "s" : ""}.`;

/** Call before checking a password. Returns an error to show, or null. */
export function signInAllowed(ip: string, email: string): string | null {
  const ipWait = attemptsPerIp.hit(ip);
  if (ipWait) return wait(ipWait);
  const emailWait = failuresPerEmail.peek(email);
  return emailWait ? wait(emailWait) : null;
}

export function signInFailed(email: string) {
  failuresPerEmail.hit(email);
}

export function signUpAllowed(ip: string): string | null {
  const s = signupsPerIp.hit(ip);
  return s ? wait(s) : null;
}
