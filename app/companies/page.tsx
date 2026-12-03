import { eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { CompanyMark, PageTitle } from "@/components/ui";
import { db, schema } from "@/lib/db";
import { KIND_LABEL } from "@/lib/format";

export const metadata: Metadata = { title: "Companies" };
export const dynamic = "force-dynamic";

export default async function CompaniesPage() {
  const rows = await db
    .select({
      company: schema.companies,
      open: sql<number>`(select count(*) from jobs j where j.company_id = ${schema.companies.id} and j.status = 'open')`,
    })
    .from(schema.companies)
    .orderBy(schema.companies.name)
    .all();
  const hiring = rows.filter((r) => r.open > 0);

  return (
    <div className="mx-auto max-w-[1240px] px-5 pt-12 md:px-8">
      <PageTitle title="Companies hiring">
        Brokerages, title and lending shops, investors and proptech teams with open roles.
      </PageTitle>
      <ul className="grid sm:grid-cols-2 lg:grid-cols-3">
        {hiring.map(({ company, open }) => (
          <li key={company.id} className="group relative border-b border-ink/12 py-7 sm:pr-8">
            <div className="flex items-center gap-4">
              <CompanyMark company={company} />
              <div className="min-w-0">
                <Link href={`/companies/${company.slug}`} className="text-[17px] font-bold after:absolute after:inset-0 group-hover:underline group-hover:decoration-tape group-hover:underline-offset-4">
                  {company.name}
                </Link>
                <p className="text-[15px] text-muted">{KIND_LABEL[company.kind]}, {company.location}</p>
              </div>
            </div>
            <p className="mt-4 line-clamp-2 text-[15px] leading-relaxed text-ink/80">{company.about}</p>
            <p className="mt-3 text-[15px] font-semibold">{open} open {open === 1 ? "role" : "roles"}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
