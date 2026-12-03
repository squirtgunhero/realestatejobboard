import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApplyForm } from "@/components/apply-form";
import { CompanyMark, CompanyName, Description, HiringContact, Redactable, ScoreTape, SegmentTag, SkillTicks } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { KIND_LABEL, SENIORITY_LABEL, WORKPLACE_LABEL, ago, salary } from "@/lib/format";
import { plainRedacted } from "@/lib/privacy";
import { getJob, getProfile, hiringContact, rankCandidatesForJob } from "@/lib/queries";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const job = await getJob((await params).slug);
  if (!job) return {};
  if (job.company.hidden) return { title: plainRedacted(job.title), description: plainRedacted(job.summary) };
  return { title: `${job.title} at ${job.company.name}`, description: job.summary };
}

export default async function JobPage({ params }: Props) {
  const { slug } = await params;
  const job = await getJob(slug);
  if (!job) notFound();

  const user = await currentUser();
  const isOwner = user?.role === "employer" && job.company.ownerId === user.id;
  const profile = user?.role === "candidate" ? await getProfile(user.id) : null;
  const match = profile?.resumeText ? (await rankCandidatesForJob(job, [profile]))[0].match : null;
  const applied =
    user && profile
      ? await db
          .select({ id: schema.applications.id, createdAt: schema.applications.createdAt })
          .from(schema.applications)
          .where(and(eq(schema.applications.jobId, job.id), eq(schema.applications.userId, user.id)))
          .get()
      : null;

  const contact = job.company.hidden ? null : await hiringContact(job.company);
  const pay = salary(job.salaryMin, job.salaryMax);
  const facts: [string, string][] = [
    ["Location", job.location],
    ["Workplace", WORKPLACE_LABEL[job.workplace]],
    ["Pay", pay ?? "Not listed"],
    ["Level", SENIORITY_LABEL[job.seniority]],
    ["Type", job.employmentType.replace("-", " ").replace(/^./, (c) => c.toUpperCase())],
    ["Posted", ago(job.createdAt)],
  ];

  return (
    <>
    <header className="bg-ink text-white">
      <div className="mx-auto max-w-[1240px] px-5 pt-10 pb-14 md:px-8">
        <Link href="/jobs" className="inline-flex items-center gap-2 text-[14px] text-white/60 hover:text-white">
          <svg aria-hidden width="12" height="10" viewBox="0 0 12 10"><path d="M5 1L1 5l4 4M1 5h11" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>
          All jobs
        </Link>
        <div className="mt-10 flex items-center gap-4">
          <CompanyMark company={job.company} size={48} />
          {job.company.hidden ? (
            <div>
              <CompanyName company={job.company} className="text-[17px]" />
              <p className="text-[14.5px] text-white/55">
                {KIND_LABEL[job.company.kind]}.{" "}
                <Link href={`/signin?next=/jobs/${job.slug}`} className="text-white underline underline-offset-4 hover:text-brand">
                  Sign in to see who&rsquo;s hiring
                </Link>
              </p>
            </div>
          ) : (
            <div>
              <Link href={`/companies/${job.company.slug}`} className="text-[17px] hover:text-brand">
                {job.company.name}
              </Link>
              <p className="text-[14.5px] text-white/55">{KIND_LABEL[job.company.kind]}, {job.company.location}</p>
            </div>
          )}
        </div>
        <h1 className="display mt-8 max-w-4xl text-[clamp(2.3rem,4.8vw,3.9rem)]"><Redactable text={job.title} /></h1>
        <p className="mt-6 max-w-2xl text-[19px] leading-normal text-white/70"><Redactable text={job.summary} /></p>
        <div className="mt-8 flex flex-wrap items-center gap-6">
          <SegmentTag segment={job.segment} />
          {job.status === "closed" && <p className="border border-white/40 px-3 py-1.5 text-[14px]">No longer taking applications</p>}
        </div>
      </div>
    </header>

    <div className="mx-auto max-w-[1240px] px-5 md:px-8">
      <div className="grid gap-12 pt-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
        <div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt className="text-[14px] text-muted">{k}</dt>
                <dd className="mt-1 text-[17px]">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="pt-8">
            <Description text={job.description} />
          </div>
          {job.skills.length > 0 && (
            <div className="grid gap-x-10 md:grid-cols-[170px_minmax(0,1fr)]">
              <h2 className="border-t border-ink pt-3.5 text-[16px] leading-snug">Skills it calls for</h2>
              <div className="pt-4 md:border-t md:border-ink">
              <ul className="flex flex-wrap gap-2">
                {job.skills.map((s) => {
                  const have = match?.matched.includes(s);
                  return (
                    <li
                      key={s}
                      className={`border px-3 py-1.5 text-[14px] ${have ? "border-brand bg-brand text-white" : "border-ink/20 bg-surface"}`}
                    >
                      {s}
                    </li>
                  );
                })}
              </ul>
              {match && <p className="mt-3 text-sm text-muted">Skills in red are on your resume.</p>}
              </div>
            </div>
          )}
        </div>

        <aside id="apply" className="lg:sticky lg:top-[92px] lg:self-start">
          <div className="bg-paper p-7">
            {isOwner ? (
              <>
                <p className="text-[20px]">You posted this role.</p>
                <Link href={`/employer/jobs/${job.id}`} className="btn-ink mt-4 w-full">See applicants</Link>
              </>
            ) : match ? (
              <>
                <ScoreTape score={match.score} />
                <div className="mt-4">
                  <SkillTicks have={match.matched.length} of={match.matched.length + match.missing.length} />
                </div>
                <ul className="mt-5 space-y-2.5 text-[15px] leading-snug">
                  {match.reasons.map((r) => (
                    <li key={r} className="relative pl-4 before:absolute before:top-[0.5em] before:left-0 before:h-px before:w-2 before:bg-brand">
                      {r}
                    </li>
                  ))}
                </ul>
                {match.missing.length > 0 && (
                  <p className="mt-4 text-sm text-muted">
                    Not on your resume: {match.missing.slice(0, 5).join(", ")}
                    {match.missing.length > 5 ? ` and ${match.missing.length - 5} more` : ""}.
                  </p>
                )}
                <div className="mt-6 border-t border-ink/12 pt-5">
                  {applied ? (
                    <p>You applied {ago(applied.createdAt).toLowerCase()}.</p>
                  ) : job.status === "open" ? (
                    <ApplyForm jobId={job.id} slug={job.slug} company={job.company.name} />
                  ) : null}
                </div>
              </>
            ) : user?.role === "candidate" ? (
              <>
                <p className="text-[22px] leading-tight">See how you fit this role</p>
                <p className="mt-2 text-[15px] text-muted">Add your resume to your profile once. We&rsquo;ll score it against this role and every other one.</p>
                <Link href="/me" className="btn-tape mt-5 w-full">Create your profile</Link>
              </>
            ) : user?.role === "employer" ? (
              <p className="text-[15px] text-muted">You&rsquo;re signed in as an employer. Candidates apply from this panel.</p>
            ) : (
              <>
                <p className="text-[22px] leading-tight">Interested?</p>
                <p className="mt-2 text-[15px] text-muted">
                  Create your free profile with your resume. You&rsquo;ll see who&rsquo;s hiring, and your fit for this role before you apply.
                </p>
                <Link href={`/signup?next=/jobs/${job.slug}`} className="btn-tape mt-5 w-full">Create your profile</Link>
                <p className="mt-3 text-center text-sm text-muted">
                  Have an account? <Link href={`/signin?next=/jobs/${job.slug}`} className="text-ink underline underline-offset-4">Sign in</Link>
                </p>
              </>
            )}
          </div>
          {contact && (
            <div className="mt-8">
              <HiringContact person={contact} />
            </div>
          )}
        </aside>
      </div>
      {!isOwner && user?.role !== "employer" && job.status === "open" && !applied && (
        <div aria-hidden className="h-16 lg:hidden" />
      )}
      {!isOwner && user?.role !== "employer" && job.status === "open" && !applied && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-white/10 bg-ink px-5 py-3 text-white lg:hidden">
          <div className="min-w-0">
            {match ? (
              <p className="text-[15px]">
                <span className={`text-[20px] tabular-nums ${match.score >= 70 ? "text-brand" : ""}`}>{match.score}%</span> fit
              </p>
            ) : (
              <p className="truncate text-[15px] text-white/70">{pay ?? "Pay not listed"}</p>
            )}
          </div>
          <Link href="#apply" className="btn-tape shrink-0 !py-3">{match ? "Apply" : "See your fit"}</Link>
        </div>
      )}
    </div>
    </>
  );
}
