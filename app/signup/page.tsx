import type { Metadata } from "next";
import { SignUpForm } from "@/components/auth-forms";
import { PageBand } from "@/components/ui";

export const metadata: Metadata = { title: "Create an account" };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ role?: string; next?: string }> }) {
  const { role, next } = await searchParams;
  return (
    <>
      <PageBand title="Create an account">Free for job seekers. Employers can post their first role right after.</PageBand>
      <div className="mx-auto max-w-[1240px] px-5 pt-12 md:px-8">
        <div className="max-w-md">
          <SignUpForm role={role === "employer" ? "employer" : "candidate"} next={next} />
        </div>
      </div>
    </>
  );
}
