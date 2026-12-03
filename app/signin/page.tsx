import type { Metadata } from "next";
import { SignInForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-5 pt-16">
      <h1 className="display text-[2.8rem]">Sign in</h1>
      <div className="mt-8">
        <SignInForm next={next} />
      </div>
    </div>
  );
}
