import type { Metadata } from "next";
import { SignUpForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Create an account" };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ role?: string; next?: string }> }) {
  const { role, next } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-5 pt-16">
      <h1 className="display text-[2.8rem]">Create an account</h1>
      <p className="mt-3 text-muted">Free for job seekers. Employers can post their first role right after.</p>
      <div className="mt-8">
        <SignUpForm role={role === "employer" ? "employer" : "candidate"} next={next} />
      </div>
    </div>
  );
}
