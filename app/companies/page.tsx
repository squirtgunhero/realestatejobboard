import { eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { CompanyMark, CompanyName, PageBand } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { KIND_LABEL } from "@/lib/format";
import { maskCompany } from "@/lib/privacy";

export const metadata: Metadata = { title: "Companies" };
export const dynamic = "force-dynamic";

export default async function CompaniesPage() {
  const rows = await db
    .select({
      company: schema.companies,
      open: sql<number>`(select count(*) from jobs j where j.company_id = ${schema.companies.id} and j.status = 'open')::int`,
    })
    .from(schema.companies)
    .orderBy(schema.companies.name);
  const signedIn = !!(await currentUser());
  const hiring = rows
    .filter((r) => r.open > 0 && r.company.approvedAt)
    .map((r) => (signedIn ? r : { ...r, company: maskCompany(r.company) }));

  return (
    <>
      <PageBand title="Companies hiring">
        Brokerages, title and lending shops, investors and proptech teams with open roles.
      </PageBand>
      <div className="mx-auto max-w-[1240px] px-5 md:px-8">
        {!signedIn && (
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 bg-paper px-6 py-5">
            <p className="text-[16px]">Company names and pages are for members. It&rsquo;s free to join.</p>
            <div className="flex items-center gap-5">
              <Link href="/signin?next=/companies" className="text-[15px] underline underline-offset-4 hover:text-brand">Sign in</Link>
              <Link href="/signup?next=/companies" className="btn-ink">Create your profile</Link>
            </div>
          </div>
        )}
        <ul className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3">
          {hiring.map(({ company, open }) => (
            <li key={company.id} className="group relative border-b border-ink/12 py-7 sm:pr-8">
              <div className="flex items-center gap-4">
                <CompanyMark company={company} />
                <div className="min-w-0">
                  {signedIn ? (
                    <Link href={`/companies/${company.slug}`} className="text-[17px] after:absolute after:inset-0 group-hover:underline group-hover:decoration-brand group-hover:underline-offset-4">
                      {company.name}
                    </Link>
                  ) : (
                    <CompanyName company={company} className="text-[17px]" />
                  )}
                  <p className="text-[15px] text-muted">{[KIND_LABEL[company.kind], company.location].filter(Boolean).join(", ")}</p>
                </div>
              </div>
              {company.about && <p className="mt-4 line-clamp-2 text-[15px] leading-relaxed text-ink/80">{company.about}</p>}
              <p className="mt-3 text-[15px] font-medium">{open} open {open === 1 ? "role" : "roles"}</p>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
