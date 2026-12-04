import Link from "next/link";
import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JobLedger, JobRow } from "@/components/job-row";
import { CompanyMark, Empty, HiringContact, LinkList } from "@/components/ui";
import { LINK_SETS, linkText } from "@/lib/links";
import { currentUser, requireUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { KIND_LABEL } from "@/lib/format";
import { hiringContact, listJobs } from "@/lib/queries";
import { first } from "@/lib/db/first";

type Props = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  return db.select().from(schema.companies).where(eq(schema.companies.slug, slug)).limit(1).then(first);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!(await currentUser())) return { title: "Company" };
  const c = await load((await params).slug);
  return c?.approvedAt ? { title: c.name, description: c.about.slice(0, 160) } : {};
}

/** Members only: company identities are hidden from signed-out visitors. */
export default async function CompanyPage({ params }: Props) {
  const { slug } = await params;
  const viewer = await requireUser(undefined, `/companies/${slug}`);
  const company = await load(slug);
  if (!company) notFound();
  // Waiting for approval: visible to its owner and admins only.
  if (!company.approvedAt && viewer.id !== company.ownerId && viewer.role !== "admin") notFound();
  const jobs = (await listJobs()).filter((j) => j.companyId === company.id);

  const contact = await hiringContact(company);
  const website = company.website ? linkText("website", company.website) : null;

  return (
    <>
      <header className="bg-ink text-white">
        <div className="mx-auto max-w-[1240px] px-5 pt-12 pb-12 md:px-8">
          <div className="flex flex-col gap-7 sm:flex-row sm:items-center">
            <CompanyMark company={company} size={104} />
            <div className="min-w-0">
              <h1 className="display text-[clamp(2.3rem,4.6vw,3.6rem)]">{company.name}</h1>
              <p className="mt-2 text-[16px] text-white/60">
                {[KIND_LABEL[company.kind], company.location, company.size].filter(Boolean).join(", ")}
              </p>
            </div>
          </div>
          {(website || Object.keys(company.links).length > 0) && (
            <div className="mt-8 flex flex-wrap items-baseline gap-x-5 gap-y-2 border-t border-white/12 pt-6">
              {website && (
                <a href={company.website} target="_blank" rel="noopener noreferrer nofollow" className="inline-block py-1 text-[15px] underline decoration-white/30 underline-offset-4 hover:text-brand hover:decoration-brand">
                  {website}
                </a>
              )}
              <LinkList links={company.links} order={LINK_SETS.company} tone="dark" />
            </div>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-[1240px] px-5 pt-12 md:px-8">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-16">
          <div>
            <h2 className="display text-[28px]">About</h2>
            <p className="mt-4 max-w-[68ch] text-[17px] leading-[1.65] whitespace-pre-line text-ink/85">{company.about || "No description yet."}</p>
          </div>
          {contact && <HiringContact person={contact} />}
        </div>

        <h2 className="display mt-16 mb-5 text-[28px]">
          Open roles <span className="text-muted">{jobs.length}</span>
        </h2>
        {jobs.length ? (
          <JobLedger showScore={false} marks={false}>{jobs.map((j) => <JobRow key={j.id} job={j} marks={false} />)}</JobLedger>
        ) : (
          <Empty title={`${company.name} has no open roles right now`} action={<Link href="/jobs" className="btn-ink">Browse all jobs</Link>}>
            Check back soon, or see who else is hiring.
          </Empty>
        )}
      </div>
    </>
  );
}
