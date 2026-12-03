import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { JobLedgerHead, JobRow } from "@/components/job-row";
import { ProfileForm, ResumeUpload } from "@/components/profile-form";
import { Empty } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { SENIORITY_LABEL, ago } from "@/lib/format";
import { getProfile, listJobs, matchesFor } from "@/lib/queries";

export const metadata: Metadata = { title: "Your matches" };

const STATUS_LABEL: Record<string, string> = {
  new: "Sent",
  reviewing: "Being reviewed",
  interview: "Interviewing",
  offer: "Offer",
  declined: "Not moving forward",
};

export default async function MePage() {
  const user = await requireUser("candidate", "/me");
  const profile = await getProfile(user.id);
  const hasResume = !!profile?.resumeText;

  const [jobs, scores, apps] = await Promise.all([
    listJobs(),
    hasResume ? matchesFor(profile!) : Promise.resolve(null),
    db
      .select({ app: schema.applications, job: schema.jobs, company: schema.companies })
      .from(schema.applications)
      .innerJoin(schema.jobs, eq(schema.jobs.id, schema.applications.jobId))
      .innerJoin(schema.companies, eq(schema.companies.id, schema.jobs.companyId))
      .where(eq(schema.applications.userId, user.id))
      .orderBy(desc(schema.applications.createdAt))
      .all(),
  ]);

  const top = scores
    ? jobs
        .map((j) => ({ j, s: scores.get(j.id)?.score ?? 0 }))
        .sort((a, b) => b.s - a.s)
        .slice(0, 10)
    : [];

  return (
    <div className="mx-auto max-w-[1240px] px-5 pt-12 md:px-8">
      <h1 className="display text-[clamp(2.4rem,5vw,3.8rem)]">{hasResume ? "Your matches" : `Welcome, ${user.name.split(" ")[0]}`}</h1>
      {!hasResume && (
        <p className="mt-4 max-w-xl text-lg text-muted">
          Finish your profile by adding your resume. We&rsquo;ll score it against every open role, with the reasons for each score.
        </p>
      )}

      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-14">
        <section aria-label="Matches">
          {hasResume ? (
            <>
              <JobLedgerHead showScore />
              <ul>
                {top.map(({ j, s }) => (
                  <JobRow key={j.id} job={j} score={s} />
                ))}
              </ul>
              <Link href="/jobs" className="mt-6 inline-block font-semibold underline decoration-ink/30 underline-offset-4 hover:decoration-tape">
                See all {jobs.length} roles ranked by fit
              </Link>
            </>
          ) : (
            <div className="max-w-xl">
              <ResumeUpload hasResume={false} />
            </div>
          )}

          <h2 className="mt-20 border-b border-ink pb-3 text-2xl font-extrabold wide tracking-tight">Profile</h2>
          <div className="mt-6 max-w-2xl">
            <ProfileForm
              p={{
                headline: profile?.headline ?? "",
                location: profile?.location ?? "",
                segments: profile?.segments ?? [],
                openToRemote: profile?.openToRemote ?? true,
                visibleToEmployers: profile?.visibleToEmployers ?? true,
                seniority: profile?.seniority ?? null,
                hasResume,
              }}
            />
          </div>
        </section>

        <aside className="space-y-10">
          {hasResume && (
            <section className="rounded-xl border border-ink/15 bg-surface p-6">
              <h2 className="text-lg font-bold">What we read from your resume</h2>
              <p className="mt-1 truncate text-sm text-muted">{profile!.resumeFileName}</p>
              <dl className="mt-5 grid grid-cols-2 gap-4">
                <div>
                  <dt className="text-sm text-muted">Level</dt>
                  <dd className="font-semibold">{profile!.seniority ? SENIORITY_LABEL[profile!.seniority] : "Unclear"}</dd>
                </div>
                <div>
                  <dt className="text-sm text-muted">Experience</dt>
                  <dd className="font-semibold">{profile!.yearsExperience != null ? `${profile!.yearsExperience} years` : "Unclear"}</dd>
                </div>
              </dl>
              <p className="mt-5 text-sm text-muted">{profile!.skills.length} skills</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {profile!.skills.map((s) => (
                  <li key={s} className="rounded-full border border-ink/20 px-2.5 py-0.5 text-[14px]">{s}</li>
                ))}
              </ul>
              {profile!.skills.length < 5 && (
                <p className="mt-3 text-sm text-muted">
                  We found few skills. Name the tools and responsibilities you handle (SkySlope, compliance review, P&amp;L)
                  in your resume and upload it again.
                </p>
              )}
              <div className="mt-6 border-t border-ink/12 pt-5">
                <ResumeUpload hasResume />
              </div>
            </section>
          )}

          <section>
            <h2 className="border-b border-ink pb-3 text-lg font-bold">Applications</h2>
            {apps.length ? (
              <ul>
                {apps.map(({ app, job, company }) => (
                  <li key={app.id} className="border-b border-ink/12 py-4">
                    <Link href={`/jobs/${job.slug}`} className="font-bold hover:underline hover:decoration-tape hover:underline-offset-4">
                      {job.title}
                    </Link>
                    <p className="text-[15px] text-muted">{company.name}</p>
                    <p className="mt-1 flex justify-between text-sm">
                      <span className={app.status === "interview" || app.status === "offer" ? "font-semibold text-tape-deep" : ""}>
                        {STATUS_LABEL[app.status]}
                      </span>
                      <span className="text-muted">{ago(app.createdAt)}</span>
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="pt-4">
                <Empty title="No applications yet">Apply from any job page. Your resume and match score go with it.</Empty>
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
