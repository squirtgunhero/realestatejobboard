import "server-only";
import { and, desc, eq, inArray, like, or, sql } from "drizzle-orm";
import { currentUser } from "./auth";
import { db, schema } from "./db";
import type { Company, Job, Links, Profile, Segment } from "./db/schema";
import { maskJob, type ShownCompany } from "./privacy";
import { rankJobs, type CandidateSignal, type JobSignal, type MatchResult } from "./match";

export type JobWithCompany = Job & { company: ShownCompany };

export interface JobFilters {
  q?: string;
  segment?: string;
  workplace?: string;
  seniority?: string;
  location?: string;
}

/**
 * Open jobs, newest first. Signed-out visitors get masked companies (see
 * lib/privacy.ts) and can't search by company name, which would reveal it.
 */
export async function listJobs(f: JobFilters = {}, limit = 200): Promise<JobWithCompany[]> {
  const signedIn = !!(await currentUser());
  const where = [eq(schema.jobs.status, "open")];
  if (f.segment && ["brokerage", "executive", "proptech"].includes(f.segment))
    where.push(eq(schema.jobs.segment, f.segment as Segment));
  if (f.workplace && ["onsite", "hybrid", "remote"].includes(f.workplace))
    where.push(eq(schema.jobs.workplace, f.workplace as Job["workplace"]));
  if (f.seniority) where.push(eq(schema.jobs.seniority, f.seniority as Job["seniority"]));
  if (f.location) where.push(like(schema.jobs.location, `%${f.location}%`));
  if (f.q) {
    for (const word of f.q.trim().split(/\s+/).slice(0, 6)) {
      const w = `%${word}%`;
      where.push(
        or(
          like(schema.jobs.title, w),
          like(schema.jobs.summary, w),
          like(schema.jobs.department, w),
          signedIn ? like(schema.companies.name, w) : undefined,
          like(schema.jobs.skills, w),
        )!,
      );
    }
  }
  const rows = await db
    .select({ job: schema.jobs, company: schema.companies })
    .from(schema.jobs)
    .innerJoin(schema.companies, eq(schema.companies.id, schema.jobs.companyId))
    .where(and(...where))
    .orderBy(desc(schema.jobs.createdAt))
    .limit(limit)
    .all();
  const jobs = rows.map((r) => ({ ...r.job, company: r.company }));
  if (signedIn) return jobs;
  const masked = jobs.map(maskJob);
  // A word that only matched the company's name must not count for a signed-out search.
  const words = f.q?.trim().toLowerCase().split(/\s+/).slice(0, 6) ?? [];
  return words.length
    ? masked.filter((j) => {
        const text = `${j.title} ${j.summary} ${j.description} ${j.department} ${j.skills.join(" ")}`.toLowerCase();
        return words.every((w) => text.includes(w));
      })
    : masked;
}

export async function getJob(slug: string): Promise<JobWithCompany | null> {
  const row = await db
    .select({ job: schema.jobs, company: schema.companies })
    .from(schema.jobs)
    .innerJoin(schema.companies, eq(schema.companies.id, schema.jobs.companyId))
    .where(eq(schema.jobs.slug, slug))
    .get();
  if (!row) return null;
  const job = { ...row.job, company: row.company };
  return (await currentUser()) ? job : maskJob(job);
}

export async function segmentCounts(): Promise<Record<string, number>> {
  const rows = await db
    .select({ segment: schema.jobs.segment, n: sql<number>`count(*)` })
    .from(schema.jobs)
    .where(eq(schema.jobs.status, "open"))
    .groupBy(schema.jobs.segment)
    .all();
  return Object.fromEntries(rows.map((r) => [r.segment, r.n]));
}

export async function getProfile(userId: string): Promise<Profile | null> {
  return (await db.select().from(schema.profiles).where(eq(schema.profiles.userId, userId)).get()) ?? null;
}

export function toJobSignal(j: Job): JobSignal {
  return {
    id: j.id,
    title: j.title,
    summary: j.summary,
    description: j.description,
    skills: j.skills,
    seniority: j.seniority,
    segment: j.segment,
    workplace: j.workplace,
    location: j.location,
  };
}

export function toCandidateSignal(p: Profile): CandidateSignal {
  return {
    resumeText: `${p.headline}\n${p.resumeText}`,
    skills: p.skills,
    seniority: p.seniority,
    yearsExperience: p.yearsExperience,
    location: p.location,
    openToRemote: p.openToRemote,
    segments: p.segments,
  };
}

/** Every open job scored for this candidate. Corpus = all open jobs, so term rarity is stable. */
export async function matchesFor(profile: Profile): Promise<Map<string, MatchResult>> {
  const open = await db.select().from(schema.jobs).where(eq(schema.jobs.status, "open")).all();
  return rankJobs(toCandidateSignal(profile), open.map(toJobSignal));
}

/** Rank a set of candidates for one job. */
export async function rankCandidatesForJob(job: Job, profiles: Profile[]) {
  const open = await db.select().from(schema.jobs).where(eq(schema.jobs.status, "open")).all();
  const corpus = open.some((j) => j.id === job.id) ? open : [...open, job];
  const signals = corpus.map(toJobSignal);
  return profiles
    .map((p) => ({ profile: p, match: rankJobs(toCandidateSignal(p), signals).get(job.id)! }))
    .sort((a, b) => b.match.score - a.match.score);
}

export async function employerCompany(userId: string): Promise<Company | null> {
  return (await db.select().from(schema.companies).where(eq(schema.companies.ownerId, userId)).get()) ?? null;
}

export async function usersByIds(ids: string[]) {
  type Person = { id: string; name: string; email: string; links: Links; photoVersion: number | null };
  if (!ids.length) return new Map<string, Person>();
  const rows: Person[] = await db
    .select({
      id: schema.users.id,
      name: schema.users.name,
      email: schema.users.email,
      links: schema.users.links,
      photoVersion: schema.users.photoVersion,
    })
    .from(schema.users)
    .where(inArray(schema.users.id, ids))
    .all();
  return new Map(rows.map((r) => [r.id, r]));
}

/** Whether the signed-in viewer may see this candidate's photo and profile. */
export async function mayViewCandidate(candidateId: string): Promise<boolean> {
  const viewer = await currentUser();
  if (!viewer) return false;
  if (viewer.id === candidateId || viewer.role === "admin") return true;
  if (viewer.role !== "employer") return false;
  const profile = await db
    .select({ visible: schema.profiles.visibleToEmployers })
    .from(schema.profiles)
    .where(eq(schema.profiles.userId, candidateId))
    .get();
  if (profile?.visible) return true;
  const applied = await db
    .select({ id: schema.applications.id })
    .from(schema.applications)
    .innerJoin(schema.jobs, eq(schema.jobs.id, schema.applications.jobId))
    .innerJoin(schema.companies, eq(schema.companies.id, schema.jobs.companyId))
    .where(and(eq(schema.applications.userId, candidateId), eq(schema.companies.ownerId, viewer.id)))
    .get();
  return !!applied;
}

/** The person who posts a company's roles, shown to candidates as the hiring contact. */
export async function hiringContact(company: Company) {
  return (
    (await db
      .select({
        id: schema.users.id,
        name: schema.users.name,
        title: schema.users.title,
        links: schema.users.links,
        photoVersion: schema.users.photoVersion,
      })
      .from(schema.users)
      .where(eq(schema.users.id, company.ownerId))
      .get()) ?? null
  );
}
