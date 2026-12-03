import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { currentUser } from "@/lib/auth";
import { NavLink } from "@/components/nav";
import { Avatar, Wordmark } from "@/components/ui";
import { signOut } from "./actions";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "MAVERIX Careers — Jobs in real estate", template: "%s | MAVERIX Careers" },
  description:
    "Jobs at brokerages, in the real estate C-suite and at proptech companies. Create your profile and see every role ranked by fit.",
};

const NAV = [
  ["/jobs", "Jobs"],
  ["/companies", "Companies"],
  ["/hire", "For employers"],
] as const;

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:bg-brand focus:px-3 focus:py-2 focus:text-white">
          Skip to content
        </a>
        <header className="sticky top-0 z-40 border-b border-white/10 bg-ink text-white">
          <div className="mx-auto flex h-[68px] max-w-[1240px] items-center gap-10 px-5 md:px-8">
            <Link href="/" aria-label="MAVERIX Careers home" className="shrink-0">
              <Wordmark height={15} />
            </Link>
            <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
              {NAV.map(([href, label]) => (
                <NavLink key={href} href={href}>{label}</NavLink>
              ))}
            </nav>
            <div className="ml-auto flex items-center gap-6">
              {user ? (
                <>
                  <span className="flex items-center gap-2.5">
                    <Avatar person={user} size={26} tone="dark" />
                    <NavLink href={user.role === "employer" ? "/employer" : "/me"}>
                      {user.role === "employer" ? "Dashboard" : "Your matches"}
                    </NavLink>
                  </span>
                  <form action={signOut}>
                    <button className="meta text-[11px] text-white/60 hover:text-white">Sign out</button>
                  </form>
                </>
              ) : (
                <>
                  <NavLink href="/signin">Sign in</NavLink>
                  <Link href="/signup?role=employer" className="btn hidden border border-brand !px-5 !py-2.5 text-[11px] text-brand hover:bg-brand hover:text-white sm:inline-flex">
                    Post a job
                  </Link>
                </>
              )}
            </div>
          </div>
          <nav className="flex gap-6 overflow-x-auto border-t border-white/10 px-5 py-1.5 md:hidden" aria-label="Main">
            {NAV.map(([href, label]) => (
              <NavLink key={href} href={href} className="shrink-0">{label}</NavLink>
            ))}
          </nav>
        </header>

        <main id="main" className="flex-1">{children}</main>

        <footer className="mt-28 bg-ink text-white">
          <div className="mx-auto grid max-w-[1240px] gap-12 px-5 pt-16 pb-10 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-8">
            <div>
              <Wordmark height={13} />
              <p className="mt-6 max-w-xs text-[20px] leading-snug">
                Hiring for the people who run real estate.
              </p>
            </div>
            <FooterCol title="Explore" links={[["/jobs?segment=brokerage", "Brokerage staff"], ["/jobs?segment=executive", "Executive"], ["/jobs?segment=proptech", "PropTech"]]} />
            <FooterCol title="Careers" links={[["/signup", "Create your profile"], ["/hire", "Post a job"], ["/companies", "Companies"]]} />
            <FooterCol title="MAVERIX" links={[["https://maverixadvisory.com", "MAVERIX Advisory"], ["https://maverixadvisory.com/solutions", "Solutions"], ["https://maverixadvisory.com/about", "About"]]} />
          </div>
          <div className="mx-auto max-w-[1240px] border-t border-white/10 px-5 py-6 md:px-8">
            <p className="text-[13px] text-white/45">{new Date().getFullYear()} © MAVERIX. All rights reserved</p>
          </div>
        </footer>
      </body>
    </html>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="text-[14px] text-white/45">{title}</p>
      <ul className="mt-4 space-y-2.5">
        {links.map(([href, label]) => (
          <li key={href}>
            {href.startsWith("http") ? (
              <a href={href} className="text-[15px] text-white/85 hover:text-white">{label}</a>
            ) : (
              <Link href={href} className="text-[15px] text-white/85 hover:text-white">{label}</Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
