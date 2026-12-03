/**
 * Company names, logos and hiring contacts are for signed-in members only.
 *
 * For signed-out visitors the real details never reach the page: the company is
 * swapped for a generic stand-in (which the UI blurs), and any mention of the
 * company in a job's text is replaced with a marker the UI renders blurred.
 * Blurring real text with CSS alone would leave it readable in the page source.
 */
import type { Company } from "./db/schema";

export type ShownCompany = Company & { hidden?: boolean };

/** Marks a redacted span inside job text. Private-use characters, so they never clash with real text. */
export const REDACTED = "company";

const STAND_IN: Record<Company["kind"], string> = {
  brokerage: "Realty Brokerage Group",
  proptech: "Software Company",
  lending: "Home Loans Co",
  title: "Title & Escrow Co",
  investment: "Capital Partners",
  other: "Real Estate Co",
};

/** Generic company of the same kind, with nothing that identifies it. */
export function maskCompany(c: Company): ShownCompany {
  return {
    ...c,
    name: STAND_IN[c.kind],
    slug: "",
    location: "",
    website: "",
    size: "",
    about: "",
    links: {},
    logoVersion: null,
    ownerId: "",
    hidden: true,
  };
}

const GENERIC = new Set(["the", "group", "realty", "partners", "capital", "collective", "title", "escrow", "home", "loans", "brokerage", "company"]);

/** The ways a posting might name its company: the full name, and its distinctive first word. */
function namesFor(c: Company): string[] {
  const names = [c.name];
  const first = c.name.split(/[\s&,]+/)[0];
  if (first.length >= 4 && !GENERIC.has(first.toLowerCase())) names.push(first);
  return names;
}

export function redact(text: string, c: Company): string {
  let out = text;
  for (const n of namesFor(c)) {
    const re = new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
    out = out.replace(re, REDACTED);
  }
  return out;
}

/** A job as a signed-out visitor may see it. */
export function maskJob<T extends { title: string; summary: string; description: string; company: Company }>(job: T): T {
  return {
    ...job,
    title: redact(job.title, job.company),
    summary: redact(job.summary, job.company),
    description: redact(job.description, job.company),
    company: maskCompany(job.company),
  };
}

/** Plain-text version for places that can't show a blur, like page titles. */
export const plainRedacted = (text: string) => text.split(REDACTED).join("the company");
