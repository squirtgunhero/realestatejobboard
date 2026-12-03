import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JobLedgerHead, JobRow } from "@/components/job-row";
import { CompanyMark, Empty } from "@/components/ui";
import { db, schema } from "@/lib/db";
import { KIND_LABEL } from "@/lib/format";
import { listJobs } from "@/lib/queries";

type Props = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  return db.select().from(schema.companies).where(eq(schema.companies.slug, slug)).get();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await load((await params).slug);
  return c ? { title: c.name, description: c.about.slice(0, 160) } : {};
}

export default async function CompanyPage({ params }: Props) {
  const company = await load((await params).slug);
  if (!company) notFound();
  const jobs = (await listJobs()).filter((j) => j.companyId === company.id);

  return (
    <div className="mx-auto max-w-[1240px] px-5 pt-12 md:px-8">
      <div className="grid gap-10 border-b border-ink/15 pb-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <CompanyMark company={company} size={64} />
          <h1 className="display mt-6 text-[clamp(2.4rem,5vw,3.8rem)]">{company.name}</h1>
          <p className="mt-5 max-w-[62ch] text-[17px] leading-relaxed text-ink/85">{company.about}</p>
        </div>
        <dl className="space-y-4 self-end text-[15px]">
          <div><dt className="text-muted">Type</dt><dd className="font-semibold">{KIND_LABEL[company.kind]}</dd></div>
          {company.location && <div><dt className="text-muted">Headquarters</dt><dd className="font-semibold">{company.location}</dd></div>}
          {company.size && <div><dt className="text-muted">Size</dt><dd className="font-semibold">{company.size}</dd></div>}
          {company.website && (
            <div>
              <dt className="text-muted">Website</dt>
              <dd><a href={company.website} rel="noopener nofollow" target="_blank" className="font-semibold underline underline-offset-4">{company.website.replace(/^https?:\/\//, "")}</a></dd>
            </div>
          )}
        </dl>
      </div>
      <h2 className="mt-12 mb-4 text-2xl font-extrabold wide tracking-tight">Open roles</h2>
      {jobs.length ? (
        <>
          <JobLedgerHead showScore={false} />
          <ul>{jobs.map((j) => <JobRow key={j.id} job={j} />)}</ul>
        </>
      ) : (
        <Empty title={`${company.name} has no open roles right now`} />
      )}
    </div>
  );
}
