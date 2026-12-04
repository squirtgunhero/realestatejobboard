import { desc, eq, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { setCompanyApproval } from "@/app/actions";
import { ChangePasswordForm } from "@/components/auth-forms";
import { Empty, PageBand } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { KIND_LABEL, ago } from "@/lib/format";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Where new companies are checked before their roles go public and they can see candidates. */
export default async function AdminPage() {
  await requireUser("admin", "/admin");
  const rows = await db
    .select({
      company: schema.companies,
      owner: { name: schema.users.name, email: schema.users.email },
      roles: sql<number>`(select count(*) from jobs j where j.company_id = ${schema.companies.id})::int`,
    })
    .from(schema.companies)
    .innerJoin(schema.users, eq(schema.users.id, schema.companies.ownerId))
    .orderBy(desc(schema.companies.createdAt));
  const waiting = rows.filter((r) => !r.company.approvedAt);
  const approved = rows.filter((r) => r.company.approvedAt);

  return (
    <>
      <PageBand title="Companies">
        Approve a company to make its roles public and let it see candidates who chose to be visible.
      </PageBand>
      <div className="mx-auto max-w-[1240px] px-5 md:px-8">
        <h2 className="display mt-12 text-[28px]">Waiting for approval ({waiting.length})</h2>
        {waiting.length ? <CompanyList rows={waiting} /> : <div className="mt-5"><Empty title="Nothing waiting">New companies show up here when an employer signs up.</Empty></div>}

        <h2 className="display mt-16 text-[28px]">Approved ({approved.length})</h2>
        {approved.length > 0 && <CompanyList rows={approved} />}

        <section id="password" className="mt-20 grid gap-8 border-t border-ink pt-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <h2 className="display text-[32px]">Password</h2>
          <ChangePasswordForm />
        </section>
      </div>
    </>
  );
}

function CompanyList({
  rows,
}: {
  rows: { company: typeof schema.companies.$inferSelect; owner: { name: string; email: string }; roles: number }[];
}) {
  return (
    <ul className="mt-5 border-t border-ink">
      {rows.map(({ company, owner, roles }) => (
        <li key={company.id} className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-ink/12 py-5">
          <div className="min-w-0">
            <p className="text-[18px]">
              <Link href={`/companies/${company.slug}`} className="underline decoration-ink/20 underline-offset-4 hover:text-brand">{company.name}</Link>
            </p>
            <p className="mt-1 text-[15px] text-muted">
              {[KIND_LABEL[company.kind], company.location, `${roles} ${roles === 1 ? "role" : "roles"}`, `joined ${ago(company.createdAt).toLowerCase()}`].filter(Boolean).join(", ")}
            </p>
            <p className="mt-1 text-[15px] break-words">
              {owner.name}, <a href={`mailto:${owner.email}`} className="underline underline-offset-4">{owner.email}</a>
              {company.website && (
                <>
                  , <a href={company.website} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-4">{company.website.replace(/^https?:\/\//, "")}</a>
                </>
              )}
            </p>
          </div>
          <form action={setCompanyApproval}>
            <input type="hidden" name="id" value={company.id} />
            <input type="hidden" name="approve" value={company.approvedAt ? "0" : "1"} />
            <button className={company.approvedAt ? "btn-line" : "btn-ink"}>
              {company.approvedAt ? "Remove approval" : "Approve"}
              <span className="sr-only"> {company.name}</span>
            </button>
          </form>
        </li>
      ))}
    </ul>
  );
}
