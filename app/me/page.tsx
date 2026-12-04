import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { ChangePasswordForm } from "@/components/auth-forms";
import { JobLedger, JobRow } from "@/components/job-row";
import { ProfileForm, ResumeUpload } from "@/components/profile-form";
import { ImagePicker } from "@/components/profile-bits";
import { Avatar, Empty, PageBand } from "@/components/ui";
import { imageUrl } from "@/lib/image-url";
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

  const [jobs, scores, apps, saved] = await Promise.all([
    listJobs(),
    hasResume ? matchesFor(profile!) : Promise.resolve(null),
    db
      .select({ app: schema.applications, job: schema.jobs, company: schema.companies })
      .from(schema.applications)
      .innerJoin(schema.jobs, eq(schema.jobs.id, schema.applications.jobId))
      .innerJoin(schema.companies, eq(schema.companies.id, schema.jobs.companyId))
      .where(eq(schema.applications.userId, user.id))
      .orderBy(desc(schema.applications.createdAt)),
    db
      .select({ job: schema.jobs, company: schema.companies, savedAt: schema.savedJobs.createdAt })
      .from(schema.savedJobs)
      .innerJoin(schema.jobs, eq(schema.jobs.id, schema.savedJobs.jobId))
      .innerJoin(schema.companies, eq(schema.companies.id, schema.jobs.companyId))
      .where(eq(schema.savedJobs.userId, user.id))
      .orderBy(desc(schema.savedJobs.createdAt)),
  ]);

  const top = scores
    ? jobs
        .map((j) => ({ j, m: scores.get(j.id)! }))
        .filter((x) => x.m)
        .sort((a, b) => b.m.score - a.m.score)
        .slice(0, 10)
    : [];

  const steps: Step[] = [
    { label: "Create your account", done: true },
    { label: "Add your resume", done: hasResume, href: "#add-resume" },
    { label: "Fill in your profile", done: !!(profile?.headline && profile?.location && (user.photoVersion || Object.keys(user.links).length)), href: "#preferences" },
    { label: "Apply to a role", done: apps.length > 0, href: "/jobs" },
  ];

  return (
    <>
      <PageBand
        label={user.name}
        title={hasResume ? "Your matches" : `Welcome, ${user.name.split(" ")[0]}`}
        after={<Progress steps={steps} />}
      >
        {hasResume
          ? "Every open role, scored against your resume. The best fits are at the top."
          : "Finish your profile by adding your resume. We\u2019ll score it against every open role, with the reasons for each score."}
      </PageBand>
    <div className="mx-auto max-w-[1240px] px-5 md:px-8">
      <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-14">
        <section aria-label="Matches" className="min-w-0">
          {hasResume ? (
            <>
              <h2 className="display mb-5 text-[28px]">Your top {top.length}</h2>
              <JobLedger showScore>
                {top.map(({ j, m }) => (
                  <JobRow key={j.id} job={j} match={m} />
                ))}
              </JobLedger>
              <Link href="/jobs" className="link-rule mt-8">
                All {jobs.length} roles, ranked by fit
              </Link>
            </>
          ) : (
            <div id="add-resume" className="max-w-xl">
              <h2 className="display text-[28px]">Add your resume</h2>
              <p className="mt-2 mb-6 text-muted">We read it for skills, level and years of experience, then score every open role. It takes a few seconds.</p>
              <ResumeUpload hasResume={false} />
            </div>
          )}

          <div id="preferences" className="mt-20 flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-4">
            <h2 className="display text-[28px]">Your profile</h2>
            <Link href={`/candidates/${user.id}`} className="inline-block py-1 text-[15px] underline underline-offset-4 hover:text-brand">
              See it as employers do
            </Link>
          </div>
          <div className="mt-8 max-w-2xl space-y-10">
            <ImagePicker
              target="user"
              current={imageUrl("user", user.id, user.photoVersion)}
              fallback={<Avatar person={user} size={96} />}
            />
            <ProfileForm
              p={{
                name: user.name,
                about: profile?.about ?? "",
                links: user.links,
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
            <section id="add-resume" className="bg-paper p-6">
              <h2 className="text-lg">What we read from your resume</h2>
              <p className="mt-1 truncate text-sm text-muted">{profile!.resumeFileName}</p>
              <dl className="mt-5 grid grid-cols-2 gap-4">
                <div>
                  <dt className="text-sm text-muted">Level</dt>
                  <dd className="font-medium">{profile!.seniority ? SENIORITY_LABEL[profile!.seniority] : "Unclear"}</dd>
                </div>
                <div>
                  <dt className="text-sm text-muted">Experience</dt>
                  <dd className="font-medium">{profile!.yearsExperience != null ? `${profile!.yearsExperience} years` : "Unclear"}</dd>
                </div>
              </dl>
              <p className="mt-5 text-sm text-muted">{profile!.skills.length} skills</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {profile!.skills.map((s) => (
                  <li key={s} className="border border-ink/20 px-2.5 py-1 text-[14px]">{s}</li>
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

          {saved.length > 0 && (
            <section>
              <h2 className="border-b border-ink pb-3 text-lg">Saved roles</h2>
              <ul>
                {saved.map(({ job, company, savedAt }) => (
                  <li key={job.id} className="border-b border-ink/12 py-4">
                    <Link href={`/jobs/${job.slug}`} className="hover:underline hover:decoration-brand hover:underline-offset-4">
                      {job.title}
                    </Link>
                    <p className="text-[15px] text-muted">{company.name}</p>
                    <p className="mt-1 flex justify-between text-sm text-muted">
                      <span>{job.status === "open" ? job.location : "No longer taking applications"}</span>
                      <span>{ago(savedAt)}</span>
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="border-b border-ink pb-3 text-lg">Applications</h2>
            {apps.length ? (
              <ul>
                {apps.map(({ app, job, company }) => (
                  <li key={app.id} className="border-b border-ink/12 py-4">
                    <Link href={`/jobs/${job.slug}`} className=" hover:underline hover:decoration-brand hover:underline-offset-4">
                      {job.title}
                    </Link>
                    <p className="text-[15px] text-muted">{company.name}</p>
                    <p className="mt-1 flex justify-between text-sm">
                      <span className={app.status === "interview" || app.status === "offer" ? "font-medium text-brand-deep" : ""}>
                        {STATUS_LABEL[app.status]}
                      </span>
                      <span className="text-muted">{ago(app.createdAt)}</span>
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="pt-4">
                <Empty title="No applications yet" action={<Link href="/jobs" className="btn-ink">Browse jobs</Link>}>Apply from any job page. Your resume and match score go with it.</Empty>
              </div>
            )}
          </section>
        </aside>
      </div>
      <section id="password" className="mx-auto mt-20 grid max-w-[1240px] gap-8 border-t border-ink px-0 pt-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <h2 className="display text-[32px]">Password</h2>
        <ChangePasswordForm />
      </section>
    </div>
    </>
  );
}

type Step = { label: string; done: boolean; href?: string };

/** The path to a complete profile. A real sequence, so the steps are numbered. */
function Progress({ steps }: { steps: Step[] }) {
  const next = steps.findIndex((s) => !s.done);
  if (next === -1) return null;
  return (
    <ol className="mt-10 grid gap-px bg-white/12 sm:grid-cols-4" aria-label="Profile progress">
      {steps.map((s, i) => {
        const current = i === next;
        const body = (
          <>
            <span className={`flex size-6 shrink-0 items-center justify-center text-[12px] tabular-nums ${s.done ? "bg-brand text-white" : current ? "border border-white text-white" : "border border-white/40 text-white/65"}`}>
              {s.done ? (
                <svg aria-hidden width="11" height="9" viewBox="0 0 14 11"><path d="M1 5.5l4 4L13 1" fill="none" stroke="currentColor" strokeWidth="2.2" /></svg>
              ) : (
                i + 1
              )}
            </span>
            <span className={s.done ? "text-white/70" : current ? "text-white" : "text-white/65"}>
              {s.label}
              <span className="sr-only">{s.done ? " (done)" : current ? " (next)" : ""}</span>
            </span>
          </>
        );
        return (
          <li key={s.label} className={`bg-ink ${current ? "shadow-[inset_0_-2px_0_var(--color-brand)]" : ""}`}>
            {current && s.href ? (
              <Link href={s.href} aria-current="step" className="flex items-center gap-3 px-4 py-4 text-[15px] hover:bg-white/5">{body}</Link>
            ) : (
              <span className="flex items-center gap-3 px-4 py-4 text-[15px]">{body}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
