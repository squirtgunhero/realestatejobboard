import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { JobForm } from "@/components/employer-forms";
import { requireUser } from "@/lib/auth";
import { employerCompany } from "@/lib/queries";

export const metadata: Metadata = { title: "Post a job" };

export default async function NewJobPage() {
  const user = await requireUser("employer", "/employer/jobs/new");
  const company = await employerCompany(user.id);
  if (!company) redirect("/employer");
  return (
    <div className="mx-auto max-w-3xl px-5 pt-10">
      <Link href="/employer" className="text-[15px] text-muted hover:text-ink">Your roles</Link>
      <h1 className="display mt-4 text-[clamp(2.2rem,5vw,3.2rem)]">Post a job</h1>
      <p className="mt-3 text-lg text-muted">For {company.name}. It goes live as soon as you post it.</p>
      <div className="mt-10">
        <JobForm job={null} />
      </div>
    </div>
  );
}
