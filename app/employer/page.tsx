import { and, desc, eq, ne, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { ChangePasswordForm } from "@/components/auth-forms";
import { CompanyForm, PersonForm } from "@/components/employer-forms";
import { ImagePicker } from "@/components/profile-bits";
import { Avatar, CompanyMark, Empty, PageBand } from "@/components/ui";
import { imageUrl } from "@/lib/image-url";
import { requireUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { ago } from "@/lib/format";
import { employerCompany, rankCandidatesForJob } from "@/lib/queries";

export const metadata: Metadata = { title: "Employer dashboard" };

export default async function EmployerPage() {
  const user = await requireUser("employer", "/employer");
  const company = await employerCompany(user.id);

  if (!company) {
    return (
      <>
        <PageBand label="Step 1 of 2" title="Set up your company">
          Candidates see this on every role you post. You can change it later.
        </PageBand>
        <div className="mx-auto max-w-[1240px] px-5 pt-12 md:px-8">
          <div className="max-w-2xl">
            <CompanyForm company={null} />
          </div>
        </div>
      </>
    );
  }

  const rows = await db
    .select({
      job: schema.jobs,
      applicants: sql<number>`(select count(*) from applications a where a.job_id = ${schema.jobs.id})`,
      fresh: sql<number>`(select count(*) from applications a where a.job_id = ${schema.jobs.id} and a.status = 'new')`,
      best: sql<number | null>`(select max(match_score) from applications a where a.job_id = ${schema.jobs.id})`,
    })
    .from(schema.jobs)
    .where(eq(schema.jobs.companyId, company.id))
    .orderBy(desc(schema.jobs.createdAt));

  // Strong matches who haven't applied, the same rule as on each role's page.
  // Candidates are shown only to approved companies.
  const visible = company.approvedAt
    ? await db
        .select()
        .from(schema.profiles)
        .where(and(eq(schema.profiles.visibleToEmployers, true), ne(schema.profiles.resumeText, "")))
    : [];
  const applied = await db
    .select({ jobId: schema.applications.jobId, userId: schema.applications.userId })
    .from(schema.applications)
    .innerJoin(schema.jobs, eq(schema.jobs.id, schema.applications.jobId))
    .where(eq(schema.jobs.companyId, company.id));
  const withMatches = await Promise.all(
    rows.map(async (r) => {
      if (r.job.status !== "open") return { ...r, strong: 0 };
      const done = new Set(applied.filter((a) => a.jobId === r.job.id).map((a) => a.userId));
      const ranked = await rankCandidatesForJob(r.job, visible.filter((p) => !done.has(p.userId)));
      return { ...r, strong: ranked.filter((x) => x.match.score >= 55).length };
    }),
  );

  const open = withMatches.filter((r) => r.job.status === "open");
  const closed = withMatches.filter((r) => r.job.status === "closed");

  return (
    <>
    <div className="bg-ink text-white">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-end justify-between gap-6 px-5 pt-12 pb-12 md:px-8">
        <div>
          <p className="text-[15px] text-white/55">{company.name}</p>
          <h1 className="display mt-4 text-[clamp(2.3rem,4.6vw,3.6rem)]">Your roles</h1>
        </div>
        <Link href="/employer/jobs/new" className="btn-tape">Post a job</Link>
      </div>
    </div>
    <div className="mx-auto max-w-[1240px] px-5 md:px-8">
      {!company.approvedAt && (
        <div role="status" className="mt-10 border-l-2 border-ink bg-paper px-6 py-5">
          <p className="text-[17px]">We&rsquo;re reviewing {company.name}.</p>
          <p className="mt-1 max-w-[68ch] text-[15px] text-muted">
            We check each new company before it goes public. You can post roles now; they go live, and you can see matching candidates, as soon as you&rsquo;re approved.
          </p>
        </div>
      )}

      {rows.length === 0 ? (
        <div className="mt-10">
          <Empty title="No roles posted yet" action={<Link href="/employer/jobs/new" className="btn-ink">Post your first role</Link>}>
            Once a role is live, applicants show up here ranked by fit, along with strong matches who haven&rsquo;t applied.
          </Empty>
        </div>
      ) : (
        <>
          <RoleTable title={`Open (${open.length})`} rows={open} />
          {closed.length > 0 && <RoleTable title={`Closed (${closed.length})`} rows={closed} />}
        </>
      )}

      <section id="company" className="mt-20 grid gap-8 border-t border-ink pt-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <div>
          <h2 className="display text-[32px]">Company profile</h2>
          <p className="mt-2 text-muted">
            Shown on your <Link href={`/companies/${company.slug}`} className="font-medium text-ink underline underline-offset-4">company page</Link> and every role.
          </p>
        </div>
        <div className="space-y-10">
          <ImagePicker
            target="company"
            shape="square"
            current={imageUrl("company", company.id, company.logoVersion)}
            fallback={<CompanyMark company={{ name: company.name }} size={96} />}
          />
          <CompanyForm company={company} />
        </div>
      </section>

      <section id="you" className="mt-20 grid gap-8 border-t border-ink pt-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <div>
          <h2 className="display text-[32px]">You, as the hiring contact</h2>
          <p className="mt-2 text-muted">Candidates see your photo, name and title on {company.name}&rsquo;s roles, so they know who&rsquo;s reading.</p>
        </div>
        <div className="space-y-10">
          <ImagePicker target="user" current={imageUrl("user", user.id, user.photoVersion)} fallback={<Avatar person={user} size={96} />} />
          <PersonForm person={{ name: user.name, title: user.title, links: user.links }} />
        </div>
      </section>

      <section id="password" className="mt-20 grid gap-8 border-t border-ink pt-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <h2 className="display text-[32px]">Password</h2>
        <ChangePasswordForm />
      </section>
    </div>
    </>
  );
}

function RoleTable({
  title,
  rows,
}: {
  title: string;
  rows: { job: typeof schema.jobs.$inferSelect; applicants: number; fresh: number; best: number | null; strong: number }[];
}) {
  return (
    <section className="mt-10">
      <h2 className="text-lg">{title}</h2>
      <div className="mt-3 hidden grid-cols-[minmax(0,1fr)_120px_120px_120px] gap-6 border-b border-ink pb-2 text-sm font-medium text-muted md:grid">
        <span>Role</span>
        <span>Applicants</span>
        <span>Best fit</span>
        <span>Posted</span>
      </div>
      <ul>
        {rows.map(({ job, applicants, fresh, best, strong }) => (
          <li key={job.id} className="group relative grid gap-1 border-b border-ink/12 py-4 md:grid-cols-[minmax(0,1fr)_120px_120px_120px] md:items-center md:gap-6">
            <div className="min-w-0">
              <Link href={`/employer/jobs/${job.id}`} className=" after:absolute after:inset-0 group-hover:underline group-hover:decoration-brand group-hover:underline-offset-4">
                {job.title}
              </Link>
              <p className="flex items-center gap-2 text-[15px] text-muted">{job.location}
              </p>
            </div>
            <p className="text-[15px]">
              {applicants > 0 ? (
                <>
                  <span className="font-medium tabular-nums">{applicants}</span>
                  <span className="md:hidden"> {applicants === 1 ? "applicant" : "applicants"}</span>
                  {fresh > 0 && <span className="ml-2 bg-brand px-2 py-0.5 text-[13px] text-white">{fresh} new</span>}
                </>
              ) : (
                <span className="text-muted">No applicants yet</span>
              )}
            </p>
            <p className={`text-[15px] ${best == null && strong === 0 ? "max-md:hidden" : ""}`}>
              {best != null ? (
                <>
                  <span className="font-medium tabular-nums">{best}%</span>
                  <span className="text-muted md:hidden"> best fit</span>
                </>
              ) : strong > 0 ? (
                <span>{strong} strong {strong === 1 ? "match" : "matches"}</span>
              ) : (
                <span className="text-muted">No matches yet</span>
              )}
            </p>
            <p className="text-[15px] text-muted">
              <span className="md:hidden">Posted {/^(Today|Yesterday)$/.test(ago(job.createdAt)) ? ago(job.createdAt).toLowerCase() : ago(job.createdAt)}</span>
              <span className="max-md:hidden">{ago(job.createdAt)}</span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
