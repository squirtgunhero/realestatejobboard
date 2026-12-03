import type { Metadata } from "next";
import { SignInForm } from "@/components/auth-forms";
import { PageBand } from "@/components/ui";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <>
      <PageBand title="Sign in" />
      <div className="mx-auto max-w-[1240px] px-5 pt-12 md:px-8">
        <div className="max-w-md">
          <SignInForm next={next} />
        </div>
      </div>
    </>
  );
}
