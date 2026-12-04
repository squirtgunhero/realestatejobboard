"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { burnPasswordCheck, currentUser, endOtherSessions, endSession, hashPassword, passwordProblem, requireUser, startSession, verifyPassword } from "@/lib/auth";
import { clientIp } from "@/lib/client-ip";
import { safeNext } from "@/lib/safe-next";
import { passwordChangeAllowed, signInAllowed, signInFailed, signUpAllowed } from "@/lib/throttle";
import { redact } from "@/lib/privacy";
import { db, schema } from "@/lib/db";
import { EMPLOYMENT, SEGMENTS, SENIORITY, WORKPLACE } from "@/lib/db/schema";
import { slugify } from "@/lib/format";
import { newId, shortId } from "@/lib/ids";
import { extractSkills, rankJobs, readResume } from "@/lib/match";
import { employerCompany, getProfile, listJobs, rankCandidatesForJob, toJobSignal } from "@/lib/queries";
import { ImageError, imageKey, readImage } from "@/lib/images";
import { readLinks } from "@/lib/links";
import { ResumeError, resumeToText } from "@/lib/resume";
import { first } from "@/lib/db/first";

export type FormState = { error?: string; ok?: string; fields?: Record<string, string> } | undefined;

function fields(fd: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === "string" && k !== "password") out[k] = v;
  return out;
}


/* ---------- Accounts ---------- */

const SignUp = z.object({
  name: z.string().trim().min(2, "Add your name.").max(80, "Keep your name under 80 characters."),
  email: z.string().trim().toLowerCase().max(254).email("That email doesn't look right."),
  password: z.string(),
  role: z.enum(["candidate", "employer"]),
});

export async function signUp(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = SignUp.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields: fields(fd) };
  const { name, email, password, role } = parsed.data;
  const weak = passwordProblem(password, email);
  if (weak) return { error: weak, fields: fields(fd) };
  const limited = await signUpAllowed(clientIp(await headers()));
  if (limited) return { error: limited, fields: fields(fd) };
  const exists = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.email, email)).limit(1).then(first);
  if (exists) return { error: "There's already an account with that email. Sign in instead.", fields: fields(fd) };

  const id = newId();
  await db.insert(schema.users).values({ id, email, name, role, passwordHash: await hashPassword(password) });
  if (role === "candidate") await db.insert(schema.profiles).values({ userId: id });
  await startSession(id);
  redirect(safeNext(fd.get("next"), role === "employer" ? "/employer" : "/me"));
}

export async function signIn(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase().slice(0, 254);
  const password = String(fd.get("password") ?? "");
  const ip = clientIp(await headers());
  const limited = await signInAllowed(ip, email);
  if (limited) return { error: limited, fields: fields(fd) };
  const user = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1).then(first);
  // Unknown emails get the same password check, so the reply time doesn't reveal which accounts exist.
  const ok = user ? await verifyPassword(password, user.passwordHash) : await burnPasswordCheck(password);
  if (!user || !ok) {
    await signInFailed(ip, email);
    return { error: "That email and password don't match an account.", fields: fields(fd) };
  }
  await startSession(user.id);
  redirect(safeNext(fd.get("next"), user.role === "admin" ? "/admin" : user.role === "employer" ? "/employer" : "/me"));
}

export async function signOut() {
  await endSession();
  redirect("/");
}

/** Changes the signed-in person's password and signs them out everywhere else. */
export async function changePassword(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("password") ?? "");
  const limited = await passwordChangeAllowed(user.id);
  if (limited) return { error: limited };
  if (!(await verifyPassword(current, user.passwordHash))) return { error: "Your current password isn't right." };
  const weak = passwordProblem(next, user.email);
  if (weak) return { error: weak };
  if (next === current) return { error: "Choose a password you haven't used here before." };
  await db.update(schema.users).set({ passwordHash: await hashPassword(next) }).where(eq(schema.users.id, user.id));
  await endOtherSessions(user.id);
  return { ok: "Password changed. You've been signed out on your other devices." };
}

/* ---------- Quick match (no account) ---------- */

export type QuickMatch = {
  error?: string;
  results?: { slug: string; title: string; company: string; location: string; score: number; matched: string[]; have: number; of: number; companyHidden: boolean }[];
  skills?: string[];
};

export async function quickMatch(_: QuickMatch | undefined, fd: FormData): Promise<QuickMatch> {
  const text = String(fd.get("text") ?? "").slice(0, 20_000);
  if (text.trim().length < 40) return { error: "Paste a few lines, at least a job title and what you did there." };
  const read = readResume(text);
  const jobs = await listJobs();
  const scores = rankJobs(
    { resumeText: text, ...read, location: String(fd.get("location") ?? ""), openToRemote: true, segments: [] },
    jobs.map(toJobSignal),
  );
  const results = jobs
    .map((j) => ({ j, m: scores.get(j.id)! }))
    .sort((a, b) => b.m.score - a.m.score)
    .slice(0, 3)
    .map(({ j, m }) => ({
      slug: j.slug,
      title: j.title,
      company: j.company.name,
      companyHidden: !!j.company.hidden,
      location: j.location,
      score: m.score,
      matched: m.matched.slice(0, 4),
      have: m.matched.length,
      of: m.matched.length + m.missing.length,
    }));
  return { results, skills: read.skills };
}

/* ---------- Candidate profile ---------- */

export async function saveProfile(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("candidate");
  const existing = await getProfile(user.id);
  let update: Partial<typeof schema.profiles.$inferInsert>;
  let ok: string;

  const file = fd.get("resume");
  if (fd.has("__upload")) {
    if (!(file instanceof File) || file.size === 0) return { error: "Choose a file to upload." };
    try {
      const { text, buffer, mime } = await resumeToText(file);
      const read = readResume(text);
      update = {
        resumeText: text,
        resumeFile: buffer,
        resumeFileName: file.name.slice(0, 120),
        resumeMime: mime,
        skills: read.skills,
        seniority: read.seniority,
        yearsExperience: read.yearsExperience,
      };
      ok = `Resume read: ${read.skills.length} skills found. Your matches are updated.`;
    } catch (e) {
      return { error: e instanceof ResumeError ? e.message : "We couldn't read that file. Try saving it again as a PDF or Word document." };
    }
  } else {
    const name = String(fd.get("name") ?? "").trim().slice(0, 80);
    if (name.length < 2) return { error: "Add your name.", fields: fields(fd) };
    const links = readLinks("candidate", fd);
    if ("error" in links) return { error: links.error, fields: fields(fd) };
    await db.update(schema.users).set({ name, links: links.links }).where(eq(schema.users.id, user.id));
    const seniority = String(fd.get("seniority") ?? "");
    update = {
      headline: String(fd.get("headline") ?? "").trim().slice(0, 140),
      about: String(fd.get("about") ?? "").trim().slice(0, 2000),
      location: String(fd.get("location") ?? "").trim().slice(0, 80),
      segments: fd.getAll("segments").map(String).filter((s) => (SEGMENTS as readonly string[]).includes(s)),
      openToRemote: fd.get("openToRemote") === "on",
      visibleToEmployers: fd.get("visibleToEmployers") === "on",
      seniority: (SENIORITY as readonly string[]).includes(seniority)
        ? (seniority as (typeof SENIORITY)[number])
        : existing?.resumeText
          ? readResume(existing.resumeText).seniority
          : null,
    };
    ok = "Profile saved.";
  }
  update.updatedAt = new Date();

  if (existing) await db.update(schema.profiles).set(update).where(eq(schema.profiles.userId, user.id));
  else await db.insert(schema.profiles).values({ userId: user.id, ...update });

  revalidatePath("/me");
  revalidatePath("/jobs");
  return { ok };
}

export async function applyToJob(_: FormState, fd: FormData): Promise<FormState> {
  const jobId = String(fd.get("jobId")).slice(0, 64);
  const slug = String(fd.get("slug")).replace(/[^a-z0-9-]/gi, "").slice(0, 120);
  const user = await requireUser("candidate", `/jobs/${slug}`);
  const profile = await getProfile(user.id);
  if (!profile?.resumeText) return { error: "Add your resume first so the employer can see it." };
  const job = await db.select().from(schema.jobs).where(eq(schema.jobs.id, jobId)).limit(1).then(first);
  const employer = job && (await db.select().from(schema.companies).where(eq(schema.companies.id, job.companyId)).limit(1).then(first));
  if (!job || job.status !== "open" || !employer?.approvedAt) return { error: "This role is no longer taking applications." };

  const [{ match }] = await rankCandidatesForJob(job, [profile]);
  await db
    .insert(schema.applications)
    .values({
      id: newId(),
      jobId,
      userId: user.id,
      note: String(fd.get("note") ?? "").slice(0, 2000),
      matchScore: match.score,
    })
    .onConflictDoNothing();
  revalidatePath(`/jobs/${slug}`);
  revalidatePath("/me");
  return { ok: "Applied" };
}

/** Saves a role to come back to, or un-saves it. Returns the new state. */
export async function toggleSavedJob(jobId: string, slug: string): Promise<{ saved: boolean } | { signIn: string }> {
  if (typeof jobId !== "string" || typeof slug !== "string") throw new Error("Bad request");
  slug = slug.replace(/[^a-z0-9-]/gi, "").slice(0, 120);
  const user = await currentUser();
  const job = await db.select({ id: schema.jobs.id }).from(schema.jobs).where(eq(schema.jobs.id, jobId)).limit(1).then(first);
  if (!job) throw new Error("Bad request");
  if (!user) return { signIn: `/signin?next=${encodeURIComponent(`/jobs/${slug}`)}` };
  const where = and(eq(schema.savedJobs.userId, user.id), eq(schema.savedJobs.jobId, jobId));
  const existing = await db.select().from(schema.savedJobs).where(where).limit(1).then(first);
  if (existing) await db.delete(schema.savedJobs).where(where);
  else await db.insert(schema.savedJobs).values({ userId: user.id, jobId }).onConflictDoNothing();
  revalidatePath("/me");
  return { saved: !existing };
}

/* ---------- Employers ---------- */

const CompanyInput = z.object({
  name: z.string().trim().min(2, "Add your company name.").max(120, "Keep the company name under 120 characters."),
  kind: z.enum(["brokerage", "proptech", "lending", "title", "investment", "other"]),
  location: z.string().trim().max(80),
  website: z.union([
    z.literal(""),
    z.string().trim().max(300).url("Website should start with https://").refine((u) => /^https?:\/\//i.test(u), "Website should start with https://"),
  ]),
  size: z.string().trim().max(80),
  about: z.string().trim().max(3000),
});

export async function saveCompany(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("employer");
  const parsed = CompanyInput.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields: fields(fd) };
  const links = readLinks("company", fd);
  if ("error" in links) return { error: links.error, fields: fields(fd) };
  const data = { ...parsed.data, links: links.links };
  const existing = await employerCompany(user.id);
  if (existing) {
    await db.update(schema.companies).set(data).where(eq(schema.companies.id, existing.id));
    revalidatePath(`/companies/${existing.slug}`);
  } else {
    let slug = slugify(parsed.data.name);
    const taken = await db.select().from(schema.companies).where(eq(schema.companies.slug, slug)).limit(1).then(first);
    if (taken) slug = `${slug}-${shortId()}`;
    await db.insert(schema.companies).values({ id: newId(), slug, ownerId: user.id, ...data });
  }
  revalidatePath("/employer");
  if (!existing) redirect("/employer/jobs/new");
  return { ok: "Company profile saved." };
}

/** The hiring contact's own details: name, title and links, shown on the company's roles. */
export async function savePerson(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("employer");
  const name = String(fd.get("name") ?? "").trim().slice(0, 80);
  if (name.length < 2) return { error: "Add your name.", fields: fields(fd) };
  const links = readLinks("person", fd);
  if ("error" in links) return { error: links.error, fields: fields(fd) };
  await db
    .update(schema.users)
    .set({ name, title: String(fd.get("title") ?? "").trim().slice(0, 80), links: links.links })
    .where(eq(schema.users.id, user.id));
  revalidatePath("/", "layout");
  return { ok: "Your details are saved." };
}

/* ---------- Pictures ---------- */

/** Uploads or removes a profile picture ("user") or the employer's company logo ("company"). */
export async function saveImage(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const target = fd.get("target") === "company" ? "company" : "user";
  let id = user.id;
  if (target === "company") {
    const company = await employerCompany(user.id);
    if (!company) return { error: "Set up your company first." };
    id = company.id;
  }
  const key = imageKey(target, id);

  if (fd.get("remove") === "1") {
    await db.delete(schema.images).where(eq(schema.images.id, key));
    await setImageVersion(target, id, null);
    revalidatePath("/", "layout");
    return { ok: target === "company" ? "Logo removed." : "Photo removed." };
  }

  const file = fd.get("image");
  if (!(file instanceof File)) return { error: "Choose an image to upload." };
  try {
    const { data, mime } = await readImage(file);
    const updatedAt = new Date();
    await db
      .insert(schema.images)
      .values({ id: key, mime, data, updatedAt })
      .onConflictDoUpdate({ target: schema.images.id, set: { mime, data, updatedAt } });
    await setImageVersion(target, id, Date.now());
  } catch (e) {
    return { error: e instanceof Error ? e.message : "We couldn't read that image." };
  }
  revalidatePath("/", "layout");
  return { ok: target === "company" ? "Logo updated." : "Photo updated." };
}

async function setImageVersion(target: "user" | "company", id: string, version: number | null) {
  if (target === "company") await db.update(schema.companies).set({ logoVersion: version }).where(eq(schema.companies.id, id));
  else await db.update(schema.users).set({ photoVersion: version }).where(eq(schema.users.id, id));
}

const JobInput = z
  .object({
    title: z.string().trim().min(3, "Add a job title.").max(120, "Keep the job title under 120 characters."),
    segment: z.enum(SEGMENTS),
    department: z.string().trim().min(2, "Pick a department.").max(80),
    seniority: z.enum(SENIORITY),
    employmentType: z.enum(EMPLOYMENT),
    workplace: z.enum(WORKPLACE),
    location: z.string().trim().min(2, "Add a location, or Remote.").max(80),
    salaryMin: z.coerce.number().int().min(0).max(5_000_000).optional().or(z.literal("").transform(() => undefined)),
    salaryMax: z.coerce.number().int().min(0).max(5_000_000).optional().or(z.literal("").transform(() => undefined)),
    summary: z.string().trim().min(10, "Add a one-line summary.").max(200, "Keep the summary under 200 characters."),
    description: z
      .string()
      .trim()
      .min(80, "The description needs a bit more detail (80 characters or more).")
      .max(15_000, "Keep the description under 15,000 characters."),
  })
  .refine((d) => !d.salaryMin || !d.salaryMax || d.salaryMin <= d.salaryMax, {
    message: "The pay range's minimum is higher than its maximum.",
  });

export async function saveJob(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("employer");
  const company = await employerCompany(user.id);
  if (!company) redirect("/employer");
  const parsed = JobInput.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields: fields(fd) };
  const d = parsed.data;

  const chosen = fd.getAll("skills").map((v) => String(v).trim().slice(0, 60)).filter(Boolean).slice(0, 30);
  const skills = chosen.length ? chosen : extractSkills(`${d.title}\n${d.summary}\n${d.description}`);
  const values = { ...d, salaryMin: d.salaryMin ?? null, salaryMax: d.salaryMax ?? null, skills };

  const id = String(fd.get("id") ?? "").slice(0, 64);
  if (id) {
    const job = await db.select().from(schema.jobs).where(and(eq(schema.jobs.id, id), eq(schema.jobs.companyId, company.id))).limit(1).then(first);
    if (!job) return { error: "That job doesn't belong to your company." };
    await db.update(schema.jobs).set(values).where(eq(schema.jobs.id, id));
    revalidatePath(`/jobs/${job.slug}`);
    revalidatePath("/employer");
    redirect(`/employer/jobs/${id}`);
  }
  const newJobId = newId();
  await db.insert(schema.jobs).values({ id: newJobId, slug: `${slugify(redact(d.title, company)) || "role"}-${shortId()}`, companyId: company.id, ...values });
  revalidatePath("/jobs");
  revalidatePath("/employer");
  redirect(`/employer/jobs/${newJobId}?posted=1`);
}

/* ---------- Admin ---------- */

/** Approves a company (its roles go public and it can see candidates) or takes approval back. */
export async function setCompanyApproval(fd: FormData) {
  const user = await requireUser("admin");
  if (user.role !== "admin") return;
  const id = String(fd.get("id")).slice(0, 64);
  const approvedAt = fd.get("approve") === "1" ? new Date() : null;
  await db.update(schema.companies).set({ approvedAt }).where(eq(schema.companies.id, id));
  revalidatePath("/", "layout");
}

export async function setJobStatus(fd: FormData) {
  const user = await requireUser("employer");
  const company = await employerCompany(user.id);
  const id = String(fd.get("id"));
  const status = fd.get("status") === "closed" ? "closed" : "open";
  if (!company) return;
  await db.update(schema.jobs).set({ status }).where(and(eq(schema.jobs.id, id), eq(schema.jobs.companyId, company.id)));
  revalidatePath(`/employer/jobs/${id}`);
  revalidatePath("/employer");
  revalidatePath("/jobs");
}

export async function setApplicationStatus(fd: FormData) {
  const user = await requireUser("employer");
  const company = await employerCompany(user.id);
  if (!company) return;
  const id = String(fd.get("id"));
  const status = String(fd.get("status"));
  if (!["new", "reviewing", "interview", "offer", "declined"].includes(status)) return;
  const app = await db
    .select({ app: schema.applications, job: schema.jobs })
    .from(schema.applications)
    .innerJoin(schema.jobs, eq(schema.jobs.id, schema.applications.jobId))
    .where(eq(schema.applications.id, id))
    .limit(1).then(first);
  if (!app || app.job.companyId !== company.id) return;
  await db
    .update(schema.applications)
    .set({ status: status as (typeof schema.applications.$inferSelect)["status"] })
    .where(eq(schema.applications.id, id));
  revalidatePath(`/employer/jobs/${app.job.id}`);
}

