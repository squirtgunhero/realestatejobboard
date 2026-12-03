import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { currentUser } from "@/lib/auth";
import { Wordmark } from "@/components/ui";
import { signOut } from "./actions";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "MAVERIX Jobs — Careers in real estate", template: "%s | MAVERIX Jobs" },
  description:
    "Jobs at brokerages, in the real estate C-suite and at proptech companies. Create your profile and see every role ranked by fit.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en">
      <body className="min-h-dvh">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:bg-ink focus:px-3 focus:py-2 focus:text-paper">
          Skip to content
        </a>
        <header className="border-b border-ink/12">
          <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-8 px-5 md:px-8">
            <Link href="/" aria-label="MAVERIX Jobs home">
              <Wordmark />
            </Link>
            <nav className="hidden items-center gap-6 text-[15px] font-medium md:flex">
              <Link href="/jobs" className="hover:text-tape">Jobs</Link>
              <Link href="/companies" className="hover:text-tape">Companies</Link>
              <Link href="/hire" className="hover:text-tape">For employers</Link>
            </nav>
            <div className="ml-auto flex items-center gap-3 text-[15px]">
              {user ? (
                <>
                  <Link href={user.role === "employer" ? "/employer" : "/me"} className="font-semibold hover:text-tape">
                    {user.role === "employer" ? "Dashboard" : "Your matches"}
                  </Link>
                  <form action={signOut}>
                    <button className="text-muted hover:text-ink">Sign out</button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/signin" className="font-medium hover:text-tape">Sign in</Link>
                  <Link href="/signup?role=employer" className="btn-ink hidden !py-2 sm:inline-flex">Post a job</Link>
                </>
              )}
            </div>
          </div>
          <nav className="flex gap-5 border-t border-ink/10 px-5 py-2.5 text-[15px] font-medium md:hidden">
            <Link href="/jobs">Jobs</Link>
            <Link href="/companies">Companies</Link>
            <Link href="/hire">For employers</Link>
          </nav>
        </header>
        <main id="main">{children}</main>
        <footer className="mt-28 border-t border-ink/12">
          <div className="mx-auto grid max-w-[1240px] gap-8 px-5 py-12 text-[15px] md:grid-cols-[1fr_auto_auto] md:px-8">
            <div>
              <Wordmark />
              <p className="mt-3 max-w-sm text-muted">
                Hiring for real estate: brokerage staff, executives and the people building its software.
              </p>
            </div>
            <ul className="space-y-2">
              <li><Link href="/jobs?segment=brokerage" className="hover:text-tape">Brokerage staff</Link></li>
              <li><Link href="/jobs?segment=executive" className="hover:text-tape">Executive</Link></li>
              <li><Link href="/jobs?segment=proptech" className="hover:text-tape">PropTech</Link></li>
            </ul>
            <ul className="space-y-2">
              <li><Link href="/signup" className="hover:text-tape">Create your profile</Link></li>
              <li><Link href="/hire" className="hover:text-tape">Post a job</Link></li>
              <li><Link href="/companies" className="hover:text-tape">Companies</Link></li>
            </ul>
          </div>
        </footer>
      </body>
    </html>
  );
}
