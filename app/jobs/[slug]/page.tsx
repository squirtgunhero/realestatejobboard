import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ApplyForm } from "@/components/apply-form";
import { CardRail, SaveButton, ShareButton } from "@/components/job-actions";
import { CompanyMark, CompanyName, Description, HiringContact, Redactable, ScoreTape, SkillTicks } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { EMPLOYMENT_LABEL, SEGMENT_LABEL, SENIORITY_LABEL, WORKPLACE_LABEL, ago, salary, salaryLong } from "@/lib/format";
import { plainRedacted } from "@/lib/privacy";
import { getJob, getProfile, hiringContact, listJobs, rankCandidatesForJob, type JobWithCompany } from "@/lib/queries";
import { first } from "@/lib/db/first";
import { shareImage } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const job = await getJob((await params).slug);
  if (!job) return {};
  const [title, description] = job.company.hidden
    ? [plainRedacted(job.title), plainRedacted(job.summary)]
    : [`${job.title} at ${job.company.name}`, job.summary];
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: "MAVERIX Careers",
      type: "website",
      images: [shareImage],
    },
  };
}

export default async function JobPage({ params }: Props) {
  const { slug } = await params;
  const job = await getJob(slug);
  if (!job) notFound();

  const user = await currentUser();
  const isEmployer = user?.role === "employer";
  const isOwner = isEmployer && job.company.ownerId === user.id;
  const profile = user?.role === "candidate" ? await getProfile(user.id) : null;
  const [match, applied, saved, contact, others] = await Promise.all([
    profile?.resumeText ? rankCandidatesForJob(job, [profile]).then((r) => r[0].match) : null,
    user && profile
      ? db
          .select({ id: schema.applications.id, createdAt: schema.applications.createdAt })
          .from(schema.applications)
          .where(and(eq(schema.applications.jobId, job.id), eq(schema.applications.userId, user.id)))
          .limit(1).then(first)
      : null,
    user
      ? db
          .select({ jobId: schema.savedJobs.jobId })
          .from(schema.savedJobs)
          .where(and(eq(schema.savedJobs.jobId, job.id), eq(schema.savedJobs.userId, user.id)))
          .limit(1).then(first)
      : null,
    job.company.hidden ? null : hiringContact(job.company),
    listJobs({}, 80),
  ]);

  // Same kind of role first, then the newest of the rest.
  const more = others
    .filter((j) => j.id !== job.id)
    .sort((a, b) => Number(b.segment === job.segment) - Number(a.segment === job.segment))
    .slice(0, 10);

  const open = job.status === "open";
  const pay = salaryLong(job.salaryMin, job.salaryMax);
  const type = EMPLOYMENT_LABEL[job.employmentType];
  const signUp = `/signup?next=/jobs/${job.slug}`;

  // One primary action, chosen for who is looking.
  const primary: { href: string; label: string } | null = isOwner
    ? { href: `/employer/jobs/${job.id}`, label: "See applicants" }
    : isEmployer || !open || applied
      ? null
      : match
        ? { href: "#apply", label: "Apply now" }
        : user
          ? { href: "/me#add-resume", label: "Add your resume to apply" }
          : { href: signUp, label: "Apply now" };

  return (
    <div className="mx-auto max-w-[860px] px-5 md:px-8">
      <Link href="/jobs" className="mt-6 inline-flex min-h-11 items-center gap-2 text-[14px] text-muted hover:text-ink">
        <svg aria-hidden width="12" height="10" viewBox="0 0 12 10"><path d="M5 1L1 5l4 4M1 5h11" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>
        All jobs
      </Link>

      <header className="pt-7 pb-8">
        <h1 className="display text-[clamp(1.9rem,4vw,2.7rem)] leading-[1.08]"><Redactable text={job.title} /></h1>
        <div className="mt-4 flex items-center gap-3">
          <CompanyMark company={job.company} size={32} />
          {job.company.hidden ? (
            <p className="text-[16px]">
              <CompanyName company={job.company} />{" "}
              <Link href={`/signin?next=/jobs/${job.slug}`} className="ml-1 text-[14.5px] text-muted underline underline-offset-4 hover:text-ink">
                Sign in to see who&rsquo;s hiring
              </Link>
            </p>
          ) : (
            <Link href={`/companies/${job.company.slug}`} className="text-[16px] underline decoration-ink/30 underline-offset-4 hover:decoration-brand">
              {job.company.name}
            </Link>
          )}
        </div>
        <div className="mt-3 space-y-0.5 text-[16px] text-ink/80">
          <p>{job.location}</p>
          <p>{WORKPLACE_LABEL[job.workplace]}</p>
          <p>{pay ? `${pay}, ${type.toLowerCase()}` : type}</p>
        </div>

        {!open && <p className="mt-5 inline-block bg-paper px-3.5 py-2 text-[15px]">No longer taking applications</p>}
        {applied && (
          <p className="mt-5 inline-flex items-center gap-2 bg-ink px-3.5 py-2 text-[15px] text-white">
            <svg aria-hidden width="13" height="10" viewBox="0 0 14 11"><path d="M1 5.5l4 4L13 1" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
            You applied {ago(applied.createdAt).toLowerCase()}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-2">
          {primary && (
            <Link href={primary.href} className="btn-tape h-11 !py-0">
              {primary.label}
            </Link>
          )}
          {!isEmployer && <SaveButton jobId={job.id} slug={job.slug} saved={!!saved} />}
          <ShareButton title={job.company.hidden ? plainRedacted(job.title) : `${job.title} at ${job.company.name}`} />
        </div>
      </header>

      <Section title="Job details">
        <dl className="space-y-6">
          <Detail icon={<PayIcon />} label="Pay" values={[pay ?? "Not listed"]} />
          <Detail icon={<BriefcaseIcon />} label="Job type" values={[type, SENIORITY_LABEL[job.seniority]]} />
          <Detail icon={<PinIcon />} label="Location" values={[job.location, WORKPLACE_LABEL[job.workplace]]} />
          <Detail icon={<ClockIcon />} label="Posted" values={[ago(job.createdAt)]} />
        </dl>
      </Section>

      {!isEmployer && open && (
        <Section title={match ? "Your fit" : "Apply"} id="apply">
          {match ? (
            <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div>
                <ScoreTape score={match.score} />
                <div className="mt-4">
                  <SkillTicks have={match.matched.length} of={match.matched.length + match.missing.length} />
                </div>
                <ul className="mt-5 list-disc space-y-1.5 pl-5 text-[15.5px] leading-snug marker:text-ink/50">
                  {match.reasons.map((r) => <li key={r}>{r}</li>)}
                </ul>
                {match.missing.length > 0 && (
                  <p className="mt-4 text-[14.5px] text-muted">
                    Not on your resume: {match.missing.slice(0, 5).join(", ")}
                    {match.missing.length > 5 ? ` and ${match.missing.length - 5} more` : ""}.
                  </p>
                )}
              </div>
              <div>
                {applied ? (
                  <p className="text-[16px]">You applied {ago(applied.createdAt).toLowerCase()}. Track it from <Link href="/me" className="underline underline-offset-4">your matches</Link>.</p>
                ) : (
                  <ApplyForm jobId={job.id} slug={job.slug} company={job.company.name} />
                )}
              </div>
            </div>
          ) : user ? (
            <p className="max-w-[60ch] text-[16px] text-ink/80">
              Add your resume to your profile once. We&rsquo;ll show how you fit this role, and every other one, before you apply.{" "}
              <Link href="/me#add-resume" className="text-ink underline underline-offset-4">Add your resume</Link>
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <p className="max-w-[52ch] text-[16px] text-ink/80">
                Create a free profile with your resume to apply. You&rsquo;ll see who&rsquo;s hiring and how well you fit first.
              </p>
              <p className="text-[15px] text-muted">
                Have an account? <Link href={`/signin?next=/jobs/${job.slug}`} className="text-ink underline underline-offset-4">Sign in</Link>
              </p>
            </div>
          )}
        </Section>
      )}

      <Section title="Full job description">
        <p className="mb-5 max-w-[70ch] text-[17px] leading-[1.6] text-ink"><Redactable text={job.summary} /></p>
        <Description text={job.description} />
        {job.skills.length > 0 && (
          <>
            <h3 className="mt-7 mb-3 text-[17px] font-semibold">Skills</h3>
            <ul className="flex flex-wrap gap-2">
              {job.skills.map((s) => {
                const have = match?.matched.includes(s);
                return (
                  <li key={s} className={`px-3 py-1.5 text-[14px] ${have ? "bg-brand text-white" : "bg-paper"}`}>
                    {s}
                  </li>
                );
              })}
            </ul>
            {match && <p className="mt-3 text-sm text-muted">Skills in red are on your resume.</p>}
          </>
        )}
      </Section>

      {contact && (
        <Section title="Hiring contact">
          <HiringContact person={contact} bare />
        </Section>
      )}

      {more.length > 0 && (
        <section className="border-t border-ink/15 py-10">
          <h2 className="text-[22px] leading-tight">Explore other jobs</h2>
          <p className="mt-1 mb-2 text-[15px] text-muted">More {SEGMENT_LABEL[job.segment].toLowerCase()} roles first</p>
          <CardRail label="Other jobs">
            {more.map((j) => <OtherJob key={j.id} job={j} />)}
          </CardRail>
        </section>
      )}

      {primary && primary.href === "#apply" && (
        <>
          <div aria-hidden className="h-16 md:hidden" />
          <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-white/10 bg-ink px-5 py-3 text-white md:hidden">
            <p className="text-[15px]">
              <span className={`text-[20px] tabular-nums ${match && match.score >= 70 ? "underline decoration-brand decoration-2 underline-offset-4" : ""}`}>{match?.score}%</span> fit
            </p>
            <Link href="#apply" className="btn-tape shrink-0 !py-3">Apply now</Link>
          </div>
        </>
      )}
    </div>
  );
}

function Section({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} className="border-t border-ink/15 py-9">
      <h2 className="mb-5 text-[22px] leading-tight">{title}</h2>
      {children}
    </section>
  );
}

function Detail({ icon, label, values }: { icon: ReactNode; label: string; values: string[] }) {
  return (
    <div className="relative pl-10">
      <dt className="text-[16px] font-semibold">
        <span aria-hidden className="absolute top-0.5 left-0 text-ink/60">{icon}</span>
        {label}
      </dt>
      <dd className="mt-2 flex flex-wrap gap-2">
        {values.map((v) => (
          <span key={v} className="bg-paper px-3 py-1.5 text-[14.5px]">{v}</span>
        ))}
      </dd>
    </div>
  );
}

function OtherJob({ job }: { job: JobWithCompany }) {
  const pay = salary(job.salaryMin, job.salaryMax);
  return (
    <li className="w-[272px] shrink-0 snap-start">
      <Link href={`/jobs/${job.slug}`} className="group flex h-full flex-col border border-ink/15 p-5 transition-colors hover:border-ink">
        <p className="text-[17px] leading-snug group-hover:underline group-hover:decoration-brand group-hover:underline-offset-4">
          <Redactable text={job.title} />
        </p>
        <p className="mt-2 text-[14.5px]"><CompanyName company={job.company} /></p>
        <p className="text-[14.5px] text-muted">{job.location}</p>
        <p className="mt-auto flex flex-wrap gap-1.5 pt-4 text-[13.5px]">
          {pay && <span className="bg-paper px-2.5 py-1">{pay}</span>}
          <span className="bg-paper px-2.5 py-1">{EMPLOYMENT_LABEL[job.employmentType]}</span>
          <span className="bg-paper px-2.5 py-1">{WORKPLACE_LABEL[job.workplace]}</span>
        </p>
      </Link>
    </li>
  );
}

const iconProps = { "aria-hidden": true, width: 20, height: 20, viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 1.5 } as const;
const PayIcon = () => (
  <svg {...iconProps}><rect x="1.5" y="5" width="17" height="10" /><circle cx="10" cy="10" r="2.2" /></svg>
);
const BriefcaseIcon = () => (
  <svg {...iconProps}><rect x="1.5" y="6" width="17" height="11" /><path d="M7 6V3h6v3M1.5 11h17" /></svg>
);
const PinIcon = () => (
  <svg {...iconProps}><path d="M10 18s6-5.5 6-10a6 6 0 0 0-12 0c0 4.5 6 10 6 10z" /><circle cx="10" cy="8" r="2" /></svg>
);
const ClockIcon = () => (
  <svg {...iconProps}><circle cx="10" cy="10" r="8" /><path d="M10 5.5V10l3 2" /></svg>
);
