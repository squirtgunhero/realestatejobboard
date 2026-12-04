import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { currentUser } from "@/lib/auth";
import { NavLink } from "@/components/nav";
import { Avatar, Wordmark } from "@/components/ui";
import { shareImage } from "@/lib/site";
import { signOut } from "./actions";
import "./globals.css";

const siteUrl =
  process.env.SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

const description =
  "Jobs at brokerages, in the real estate C-suite and at proptech companies. Create your profile and see every role ranked by fit.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "MAVERIX Careers: Jobs in real estate", template: "%s | MAVERIX Careers" },
  description,
  openGraph: { type: "website", siteName: "MAVERIX Careers", description, images: [shareImage] },
  twitter: { card: "summary_large_image", images: [shareImage.url] },
};


export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:bg-brand focus:px-3 focus:py-2 focus:text-white">
          Skip to content
        </a>
        <header className="sticky top-0 z-40 border-b border-white/10 bg-ink text-white">
          <div className="mx-auto flex h-[68px] max-w-[1240px] items-center gap-3 px-4 sm:gap-4 sm:px-5 md:px-8">
            <Link href="/" aria-label="MAVERIX Careers home" className="shrink-0 max-[400px]:[&_svg]:h-[12px] max-[400px]:[&_svg]:w-auto">
              <Wordmark height={15} compact />
            </Link>
            <nav className="ml-auto flex items-center gap-3 sm:gap-7 max-[400px]:[&_.meta]:tracking-[0.16em]" aria-label="Main">
              <NavLink href="/jobs" className="max-sm:hidden">Jobs</NavLink>
              {user ? (
                <>
                  <span className="flex items-center gap-2.5">
                    <span className="hidden sm:inline-flex"><Avatar person={user} size={26} tone="dark" /></span>
                    <NavLink href={user.role === "admin" ? "/admin" : user.role === "employer" ? "/employer" : "/me"}>
                      {user.role === "admin" ? "Admin" : user.role === "employer" ? "Dashboard" : <><span className="max-sm:hidden">Your matches</span><span className="sm:hidden">Matches</span></>}
                    </NavLink>
                  </span>
                  <form action={signOut} className="flex">
                    <button className="meta m-0 appearance-none border-0 bg-transparent p-0 py-2 leading-[inherit] whitespace-nowrap text-white/70 hover:text-white">
                      Sign out
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <NavLink href="/signin">Sign in</NavLink>
                  <Link href="/signup?role=employer" className="btn shrink-0 border border-brand !px-3 !py-2 text-[12px] !tracking-[0.2em] text-white max-[400px]:!px-2.5 max-[400px]:!tracking-[0.12em] hover:bg-brand sm:!px-5 sm:!py-2.5">
                    Post a job
                  </Link>
                </>
              )}
            </nav>
          </div>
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
            <p className="text-[14px] text-white/60">{new Date().getFullYear()} © MAVERIX. All rights reserved</p>
          </div>
        </footer>
      </body>
    </html>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="text-[14px] text-white/60">{title}</p>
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
