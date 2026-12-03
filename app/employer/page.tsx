import { desc, eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { CompanyForm } from "@/components/employer-forms";
import { Empty, SegmentMark } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { ago } from "@/lib/format";
import { employerCompany } from "@/lib/queries";

export const metadata: Metadata = { title: "Employer dashboard" };

export default async function EmployerPage() {
  const user = await requireUser("employer", "/employer");
  const company = await employerCompany(user.id);

  if (!company) {
    return (
      <div className="mx-auto max-w-2xl px-5 pt-12">
        <h1 className="display text-[clamp(2.2rem,5vw,3.2rem)]">Set up your company</h1>
        <p className="mt-4 text-lg text-muted">Candidates see this on every role you post. You can change it later.</p>
        <div className="mt-8">
          <CompanyForm company={null} />
        </div>
      </div>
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
    .orderBy(desc(schema.jobs.createdAt))
    .all();

  const open = rows.filter((r) => r.job.status === "open");
  const closed = rows.filter((r) => r.job.status === "closed");

  return (
    <div className="mx-auto max-w-[1240px] px-5 pt-12 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-ink/15 pb-8">
        <div>
          <p className="text-[17px] font-semibold text-muted">{company.name}</p>
          <h1 className="display mt-2 text-[clamp(2.4rem,5vw,3.8rem)]">Your roles</h1>
        </div>
        <Link href="/employer/jobs/new" className="btn-tape !px-6 !py-3">Post a job</Link>
      </div>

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

      <section className="mt-20 grid gap-8 border-t border-ink pt-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <div>
          <h2 className="text-2xl font-extrabold wide tracking-tight">Company profile</h2>
          <p className="mt-2 text-muted">
            Shown on your <Link href={`/companies/${company.slug}`} className="font-semibold text-ink underline underline-offset-4">company page</Link> and every role.
          </p>
        </div>
        <CompanyForm company={company} />
      </section>
    </div>
  );
}

function RoleTable({
  title,
  rows,
}: {
  title: string;
  rows: { job: typeof schema.jobs.$inferSelect; applicants: number; fresh: number; best: number | null }[];
}) {
  return (
    <section className="mt-10">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-3 hidden grid-cols-[minmax(0,1fr)_120px_120px_120px] gap-6 border-b border-ink pb-2 text-sm font-semibold text-muted md:grid">
        <span>Role</span>
        <span>Applicants</span>
        <span>Best fit</span>
        <span>Posted</span>
      </div>
      <ul>
        {rows.map(({ job, applicants, fresh, best }) => (
          <li key={job.id} className="group relative grid gap-1 border-b border-ink/12 py-4 md:grid-cols-[minmax(0,1fr)_120px_120px_120px] md:items-center md:gap-6">
            <div className="min-w-0">
              <Link href={`/employer/jobs/${job.id}`} className="font-bold after:absolute after:inset-0 group-hover:underline group-hover:decoration-tape group-hover:underline-offset-4">
                {job.title}
              </Link>
              <p className="flex items-center gap-2 text-[15px] text-muted">
                <SegmentMark segment={job.segment} size={8} /> {job.location}
              </p>
            </div>
            <p className="text-[15px]">
              <span className="font-semibold tabular-nums">{applicants}</span>
              {fresh > 0 && <span className="ml-2 rounded-full bg-tape px-2 py-0.5 text-xs font-bold text-white">{fresh} new</span>}
            </p>
            <p className={`text-[15px] font-semibold tabular-nums ${best && best >= 70 ? "text-tape-deep" : ""}`}>{best != null ? `${best}%` : "—"}</p>
            <p className="text-[15px] text-muted">{ago(job.createdAt)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
