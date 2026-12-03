import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApplyForm } from "@/components/apply-form";
import { CompanyMark, Description, ScoreTape, SegmentTag } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { KIND_LABEL, SENIORITY_LABEL, WORKPLACE_LABEL, ago, salary } from "@/lib/format";
import { getJob, getProfile, rankCandidatesForJob } from "@/lib/queries";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const job = await getJob((await params).slug);
  return job ? { title: `${job.title} at ${job.company.name}`, description: job.summary } : {};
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
    <div className="mx-auto max-w-[1240px] px-5 pt-10 md:px-8">
      <Link href="/jobs" className="text-[15px] text-muted hover:text-ink">All jobs</Link>

      <header className="mt-6 border-b border-ink/15 pb-10">
        <div className="flex items-center gap-4">
          <CompanyMark company={job.company} size={52} />
          <div>
            <Link href={`/companies/${job.company.slug}`} className="text-[17px] font-bold hover:underline hover:decoration-tape hover:underline-offset-4">
              {job.company.name}
            </Link>
            <p className="text-[15px] text-muted">{KIND_LABEL[job.company.kind]}, {job.company.location}</p>
          </div>
        </div>
        <h1 className="display mt-8 max-w-4xl text-[clamp(2.3rem,5.2vw,4.2rem)]">{job.title}</h1>
        <p className="mt-5 max-w-2xl text-[19px] leading-normal text-ink/80">{job.summary}</p>
        <div className="mt-6"><SegmentTag segment={job.segment} /></div>
        {job.status === "closed" && (
          <p className="mt-6 inline-block rounded-md bg-ink px-3 py-1.5 text-sm font-semibold text-paper">No longer taking applications</p>
        )}
      </header>

      <div className="grid gap-12 pt-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
        <div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt className="text-sm text-muted">{k}</dt>
                <dd className="mt-0.5 text-[16px] font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 border-t border-ink/12 pt-2">
            <Description text={job.description} />
          </div>
          {job.skills.length > 0 && (
            <div className="mt-10">
              <h2 className="text-lg font-bold">Skills this role calls for</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {job.skills.map((s) => {
                  const have = match?.matched.includes(s);
                  return (
                    <li
                      key={s}
                      className={`rounded-full border px-3 py-1 text-[14.5px] ${have ? "border-tape bg-tape/10 font-semibold text-tape-deep" : "border-ink/20"}`}
                    >
                      {s}
                    </li>
                  );
                })}
              </ul>
              {match && <p className="mt-2 text-sm text-muted">Highlighted skills appear on your resume.</p>}
            </div>
          )}
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-xl border border-ink/15 bg-surface p-6">
            {isOwner ? (
              <>
                <p className="font-bold">You posted this role.</p>
                <Link href={`/employer/jobs/${job.id}`} className="btn-ink mt-4 w-full">See applicants</Link>
              </>
            ) : match ? (
              <>
                <ScoreTape score={match.score} />
                <ul className="mt-5 space-y-2.5 text-[15px] leading-snug">
                  {match.reasons.map((r) => (
                    <li key={r} className="relative pl-4 before:absolute before:top-[0.5em] before:left-0 before:h-1.5 before:w-1.5 before:bg-ink/50">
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
                    <p className="font-semibold">You applied {ago(applied.createdAt).toLowerCase()}.</p>
                  ) : job.status === "open" ? (
                    <ApplyForm jobId={job.id} slug={job.slug} company={job.company.name} />
                  ) : null}
                </div>
              </>
            ) : user?.role === "candidate" ? (
              <>
                <p className="text-lg font-bold">See how you fit this role</p>
                <p className="mt-2 text-[15px] text-muted">Add your resume to your profile once. We&rsquo;ll score it against this role and every other one.</p>
                <Link href="/me" className="btn-tape mt-5 w-full">Create your profile</Link>
              </>
            ) : user?.role === "employer" ? (
              <p className="text-[15px] text-muted">You&rsquo;re signed in as an employer. Candidates apply from this panel.</p>
            ) : (
              <>
                <p className="text-lg font-bold">Interested?</p>
                <p className="mt-2 text-[15px] text-muted">
                  Create your free profile with your resume. You&rsquo;ll see your fit for this role before you apply.
                </p>
                <Link href={`/signup?next=/jobs/${job.slug}`} className="btn-tape mt-5 w-full">Create your profile</Link>
                <p className="mt-3 text-center text-sm text-muted">
                  Have an account? <Link href={`/signin?next=/jobs/${job.slug}`} className="font-semibold text-ink underline underline-offset-4">Sign in</Link>
                </p>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
