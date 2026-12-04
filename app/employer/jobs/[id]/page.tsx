import { and, eq, ne } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { setJobStatus } from "@/app/actions";
import { StatusSelect } from "@/components/status-select";
import { Avatar, Empty, LinkList, ScoreTape, SegmentTag } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import type { Links, Profile } from "@/lib/db/schema";
import { LINK_SETS } from "@/lib/links";
import { SENIORITY_LABEL, WORKPLACE_LABEL, ago, salary } from "@/lib/format";
import type { MatchResult } from "@/lib/match";
import { employerCompany, rankCandidatesForJob, usersByIds } from "@/lib/queries";
import { first } from "@/lib/db/first";

export const metadata: Metadata = { title: "Applicants" };

export default async function EmployerJobPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ posted?: string }>;
}) {
  const { id } = await params;
  const { posted } = await searchParams;
  const user = await requireUser("employer", `/employer/jobs/${id}`);
  const company = await employerCompany(user.id);
  if (!company) notFound();
  const job = await db.select().from(schema.jobs).where(and(eq(schema.jobs.id, id), eq(schema.jobs.companyId, company.id))).limit(1).then(first);
  if (!job) notFound();

  const apps = await db
    .select({ app: schema.applications, profile: schema.profiles })
    .from(schema.applications)
    .innerJoin(schema.profiles, eq(schema.profiles.userId, schema.applications.userId))
    .where(eq(schema.applications.jobId, job.id));
  const appliedIds = new Set(apps.map((a) => a.profile.userId));

  // Candidates who haven't applied are shown only to approved companies.
  const visible = company.approvedAt
    ? await db
        .select()
        .from(schema.profiles)
        .where(and(eq(schema.profiles.visibleToEmployers, true), ne(schema.profiles.resumeText, "")))
    : [];

  const [rankedApplicants, rankedOthers] = await Promise.all([
    rankCandidatesForJob(job, apps.map((a) => a.profile)),
    rankCandidatesForJob(job, visible.filter((p) => !appliedIds.has(p.userId))),
  ]);
  const suggestions = rankedOthers.filter((r) => r.match.score >= 55).slice(0, 8);
  const people = await usersByIds([...rankedApplicants, ...suggestions].map((r) => r.profile.userId));
  const appByUser = new Map(apps.map((a) => [a.profile.userId, a.app]));

  return (
    <>
    <header className="bg-ink text-white">
      <div className="mx-auto max-w-[1240px] px-5 pt-10 pb-14 md:px-8">
        <Link href="/employer" className="link-rule text-white/60">Your roles</Link>
        <div className="mt-10 flex flex-wrap items-end justify-between gap-8">
          <div>
            <SegmentTag segment={job.segment} />
            <h1 className="display mt-5 text-[clamp(2.4rem,5vw,4rem)]">{job.title}</h1>
            <p className="mt-4 text-[17px] text-white/65">
              {job.location}, {WORKPLACE_LABEL[job.workplace].toLowerCase()}. {SENIORITY_LABEL[job.seniority]}.{" "}
              {salary(job.salaryMin, job.salaryMax) ?? "Pay not listed"}. Posted {ago(job.createdAt).toLowerCase()}.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/jobs/${job.slug}`} className="btn-line text-white">View posting</Link>
            <Link href={`/employer/jobs/${job.id}/edit`} className="btn-line text-white">Edit job</Link>
            <form action={setJobStatus}>
              <input type="hidden" name="id" value={job.id} />
              <input type="hidden" name="status" value={job.status === "open" ? "closed" : "open"} />
              <button className="btn-tape">{job.status === "open" ? "Close role" : "Reopen role"}</button>
            </form>
          </div>
        </div>
      </div>
    </header>

    <div className="mx-auto max-w-[1240px] px-5 md:px-8">
      {posted && (
        <p role="status" className="mt-10 border-l-2 border-brand bg-paper px-5 py-4">
          Your role is live. We matched {job.skills.length} skills from the description; adjust them under Edit job if any are off.
        </p>
      )}

      <section className="mt-14">
        <h2 className="display text-[32px]">
          Applicants <span className="text-muted">{rankedApplicants.length}</span>
        </h2>
        <p className="mt-1 text-muted">Best fit first. Scores update when a candidate updates their resume.</p>
        {rankedApplicants.length ? (
          <ul className="mt-5 border-t border-ink">
            {rankedApplicants.map(({ profile, match }) => {
              const app = appByUser.get(profile.userId)!;
              return (
                <CandidateRow key={profile.userId} profile={profile} match={match} person={people.get(profile.userId)}>
                  <div className="space-y-2">
                    <StatusSelect id={app.id} status={app.status} />
                    <p className="text-sm text-muted">Applied {ago(app.createdAt).toLowerCase()}</p>
                  </div>
                  {app.note && <blockquote className="col-span-full mt-1 border-l-2 border-ink/30 pl-3 text-[15px] text-ink/80">{app.note}</blockquote>}
                </CandidateRow>
              );
            })}
          </ul>
        ) : (
          <div className="mt-5">
            <Empty title={company.approvedAt ? "No applicants yet" : "Waiting for approval"} action={<Link href={`/jobs/${job.slug}`} className="btn-line">View the posting</Link>}>
              {company.approvedAt
                ? "New roles usually see their first applicants within a few days. In the meantime, look at the strong matches below."
                : "This role goes live once we've approved your company. Only you can see it until then."}
            </Empty>
          </div>
        )}
      </section>

      <section className="mt-16">
        <h2 className="display text-[32px]">Strong matches who haven&rsquo;t applied</h2>
        <p className="mt-1 max-w-2xl text-muted">
          Candidates who chose to be visible to employers and score 55% or higher for this role. Reach out by email.
        </p>
        {suggestions.length ? (
          <ul className="mt-5 border-t border-ink">
            {suggestions.map(({ profile, match }) => {
              const person = people.get(profile.userId);
              return (
                <CandidateRow key={profile.userId} profile={profile} match={match} person={person}>
                  {person && (
                    <a href={`mailto:${person.email}?subject=${encodeURIComponent(`${job.title} at ${company.name}`)}`} className="btn-line self-start !py-2 text-sm">
                      Email {person.name.split(" ")[0]}
                    </a>
                  )}
                </CandidateRow>
              );
            })}
          </ul>
        ) : (
          <div className="mt-5">
            <Empty title="No strong matches yet" action={<Link href={`/employer/jobs/${job.id}/edit`} className="btn-line">Review the skills</Link>}>
              As more candidates upload resumes, the ones who fit will show up here. Checking the role&rsquo;s skills helps us find them.
            </Empty>
          </div>
        )}
      </section>
    </div>
    </>
  );
}

function CandidateRow({
  profile,
  match,
  person,
  children,
}: {
  profile: Profile;
  match: MatchResult;
  person?: { id: string; name: string; links: Links; photoVersion: number | null };
  children: React.ReactNode;
}) {
  return (
    <li className="grid gap-x-8 gap-y-4 border-b border-ink/12 py-6 md:grid-cols-[56px_minmax(0,1fr)_150px_190px]">
      <Avatar person={person ?? { id: profile.userId, name: "Candidate" }} size={56} />
      <div className="min-w-0">
        <Link href={`/candidates/${profile.userId}`} className="text-[17px] underline decoration-ink/20 underline-offset-4 hover:text-brand hover:decoration-brand">
          {person?.name ?? "Candidate"}
        </Link>
        <p className="text-[15px] text-ink/80">{profile.headline || "No headline"}</p>
        <p className="mt-1 text-sm text-muted">
          {[profile.location, profile.seniority && SENIORITY_LABEL[profile.seniority], profile.yearsExperience != null && `${profile.yearsExperience} years`]
            .filter(Boolean)
            .join(", ")}
        </p>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {match.matched.map((s) => (
            <li key={s} className="inline-flex items-center gap-1.5 border border-ink px-2.5 py-0.5 text-[14px]"><svg aria-hidden width="10" height="8" viewBox="0 0 14 11"><path d="M1 5.5l4 4L13 1" fill="none" stroke="currentColor" strokeWidth="2" /></svg>{s}<span className="sr-only"> (has it)</span></li>
          ))}
          {match.missing.slice(0, 4).map((s) => (
            <li key={s} className="border border-dashed border-ink/30 px-2.5 py-0.5 text-[14px] text-muted">{s}<span className="sr-only"> (missing)</span></li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-5 gap-y-2">
          {profile.resumeFileName && (
            <a href={`/api/resume/${profile.userId}`} className="text-[15px] font-medium underline decoration-ink/30 underline-offset-4 hover:decoration-brand">
              Resume
            </a>
          )}
          {person && <LinkList links={person.links} order={LINK_SETS.candidate} />}
        </div>
      </div>
      <ScoreTape score={match.score} compact />
      {children}
    </li>
  );
}
