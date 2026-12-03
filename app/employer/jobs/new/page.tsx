import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { JobForm } from "@/components/employer-forms";
import { PageBand } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { employerCompany } from "@/lib/queries";

export const metadata: Metadata = { title: "Post a job" };

export default async function NewJobPage() {
  const user = await requireUser("employer", "/employer/jobs/new");
  const company = await employerCompany(user.id);
  if (!company) redirect("/employer");
  return (
    <>
      <PageBand label={company.name} title="Post a job">
        It goes live as soon as you post it.
      </PageBand>
      <div className="mx-auto max-w-[1240px] px-5 pt-12 md:px-8">
        <div className="max-w-3xl">
          <JobForm job={null} />
        </div>
      </div>
    </>
  );
}
