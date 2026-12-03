import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JobForm } from "@/components/employer-forms";
import { requireUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { employerCompany } from "@/lib/queries";

export const metadata: Metadata = { title: "Edit job" };

export default async function EditJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser("employer", `/employer/jobs/${id}/edit`);
  const company = await employerCompany(user.id);
  if (!company) notFound();
  const job = await db.select().from(schema.jobs).where(and(eq(schema.jobs.id, id), eq(schema.jobs.companyId, company.id))).get();
  if (!job) notFound();
  return (
    <div className="mx-auto max-w-3xl px-5 pt-10">
      <Link href={`/employer/jobs/${job.id}`} className="text-[15px] text-muted hover:text-ink">{job.title}</Link>
      <h1 className="display mt-4 text-[clamp(2.2rem,5vw,3.2rem)]">Edit job</h1>
      <div className="mt-10">
        <JobForm job={job} />
      </div>
    </div>
  );
}
