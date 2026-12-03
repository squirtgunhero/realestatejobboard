import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JobForm } from "@/components/employer-forms";
import { PageBand } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { employerCompany } from "@/lib/queries";
import { first } from "@/lib/db/first";

export const metadata: Metadata = { title: "Edit job" };

export default async function EditJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser("employer", `/employer/jobs/${id}/edit`);
  const company = await employerCompany(user.id);
  if (!company) notFound();
  const job = await db.select().from(schema.jobs).where(and(eq(schema.jobs.id, id), eq(schema.jobs.companyId, company.id))).limit(1).then(first);
  if (!job) notFound();
  return (
    <>
      <PageBand label={job.title} title="Edit job" />
      <div className="mx-auto max-w-[1240px] px-5 pt-12 md:px-8">
        <div className="max-w-3xl">
          <JobForm job={job} />
        </div>
      </div>
    </>
  );
}
