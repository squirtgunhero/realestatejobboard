import "server-only";
import { and, desc, eq, ilike, inArray, isNotNull, or, sql } from "drizzle-orm";
import { currentUser } from "./auth";
import { db, schema } from "./db";
import type { Company, Job, Links, Profile, Segment } from "./db/schema";
import { maskJob, type ShownCompany } from "./privacy";
import { rankJobs, type CandidateSignal, type JobSignal, type MatchResult } from "./match";
import { first } from "@/lib/db/first";

export type JobWithCompany = Job & { company: ShownCompany };

/** Searched words are matched literally: % and _ aren't wildcards. */
const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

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
  const where = [eq(schema.jobs.status, "open"), isNotNull(schema.companies.approvedAt)];
  if (f.segment && ["brokerage", "executive", "proptech"].includes(f.segment))
    where.push(eq(schema.jobs.segment, f.segment as Segment));
  if (f.workplace && ["onsite", "hybrid", "remote"].includes(f.workplace))
    where.push(eq(schema.jobs.workplace, f.workplace as Job["workplace"]));
  if (f.seniority) where.push(eq(schema.jobs.seniority, f.seniority as Job["seniority"]));
  if (f.location) where.push(ilike(schema.jobs.location, `%${escapeLike(f.location)}%`));
  if (f.q) {
    for (const word of f.q.trim().split(/\s+/).slice(0, 6)) {
      const w = `%${escapeLike(word)}%`;
      where.push(
        or(
          ilike(schema.jobs.title, w),
          ilike(schema.jobs.summary, w),
          ilike(schema.jobs.department, w),
          signedIn ? ilike(schema.companies.name, w) : undefined,
          sql`${schema.jobs.skills}::text ilike ${w}`,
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
    .limit(limit);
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
    .limit(1).then(first);
  if (!row) return null;
  const job = { ...row.job, company: row.company };
  const viewer = await currentUser();
  // A company waiting for approval: only its owner (and admins) can see its roles.
  if (!row.company.approvedAt && viewer?.id !== row.company.ownerId && viewer?.role !== "admin") return null;
  return viewer ? job : maskJob(job);
}

export async function segmentCounts(): Promise<Record<string, number>> {
  const rows = await db
    .select({ segment: schema.jobs.segment, n: sql<number>`count(*)::int` })
    .from(schema.jobs)
    .innerJoin(schema.companies, eq(schema.companies.id, schema.jobs.companyId))
    .where(and(eq(schema.jobs.status, "open"), isNotNull(schema.companies.approvedAt)))
    .groupBy(schema.jobs.segment);
  return Object.fromEntries(rows.map((r) => [r.segment, r.n]));
}

export async function getProfile(userId: string): Promise<Profile | null> {
  return (await db.select().from(schema.profiles).where(eq(schema.profiles.userId, userId)).limit(1).then(first)) ?? null;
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

/** Open roles at approved companies: what the public can see, and what scores are measured against. */
async function liveJobs(): Promise<Job[]> {
  const rows = await db
    .select({ job: schema.jobs })
    .from(schema.jobs)
    .innerJoin(schema.companies, eq(schema.companies.id, schema.jobs.companyId))
    .where(and(eq(schema.jobs.status, "open"), isNotNull(schema.companies.approvedAt)));
  return rows.map((r) => r.job);
}

/** Every open job scored for this candidate. Corpus = all open jobs, so term rarity is stable. */
export async function matchesFor(profile: Profile): Promise<Map<string, MatchResult>> {
  const open = await liveJobs();
  return rankJobs(toCandidateSignal(profile), open.map(toJobSignal));
}

/** Rank a set of candidates for one job. */
export async function rankCandidatesForJob(job: Job, profiles: Profile[]) {
  const open = await liveJobs();
  const corpus = open.some((j) => j.id === job.id) ? open : [...open, job];
  const signals = corpus.map(toJobSignal);
  return profiles
    .map((p) => ({ profile: p, match: rankJobs(toCandidateSignal(p), signals).get(job.id)! }))
    .sort((a, b) => b.match.score - a.match.score);
}

export async function employerCompany(userId: string): Promise<Company | null> {
  return (await db.select().from(schema.companies).where(eq(schema.companies.ownerId, userId)).limit(1).then(first)) ?? null;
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
    .where(inArray(schema.users.id, ids));
  return new Map(rows.map((r) => [r.id, r]));
}

/** Whether the signed-in viewer may see this candidate's photo and profile. */
export async function mayViewCandidate(candidateId: string): Promise<boolean> {
  const viewer = await currentUser();
  if (!viewer) return false;
  if (viewer.id === candidateId || viewer.role === "admin") return true;
  if (viewer.role !== "employer") return false;
  // Only employers whose company has been approved can look at candidates.
  const company = await employerCompany(viewer.id);
  if (!company?.approvedAt) return false;
  const profile = await db
    .select({ visible: schema.profiles.visibleToEmployers })
    .from(schema.profiles)
    .where(eq(schema.profiles.userId, candidateId))
    .limit(1).then(first);
  if (profile?.visible) return true;
  const applied = await db
    .select({ id: schema.applications.id })
    .from(schema.applications)
    .innerJoin(schema.jobs, eq(schema.jobs.id, schema.applications.jobId))
    .innerJoin(schema.companies, eq(schema.companies.id, schema.jobs.companyId))
    .where(and(eq(schema.applications.userId, candidateId), eq(schema.companies.ownerId, viewer.id)))
    .limit(1).then(first);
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
      .limit(1).then(first)) ?? null
  );
}
