import type { Metadata } from "next";
import Link from "next/link";
import { SegmentMark } from "@/components/ui";
import { SEGMENT_LABEL } from "@/lib/format";

export const metadata: Metadata = { title: "Hire on MAVERIX" };

const WHO: [string, string, string[]][] = [
  ["brokerage", "Brokerages", ["Transaction coordinators", "Office and operations managers", "Marketing", "Compliance", "Agent services"]],
  ["executive", "Leadership searches", ["Managing and designated brokers", "Regional leaders", "COO, CFO, CEO", "Portfolio operators for investors"]],
  ["proptech", "PropTech companies", ["Engineering and data", "Product and design", "Sales and partnerships", "Customer success"]],
];

export default function HirePage() {
  return (
    <div className="mx-auto max-w-[1240px] px-5 pt-14 md:px-8">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div>
          <h1 className="display text-[clamp(2.6rem,6vw,5rem)]">Find people who already know how real estate works.</h1>
          <p className="mt-6 max-w-xl text-[19px] leading-[1.55] text-ink/80">
            Every applicant arrives with a match score against your role: the skills they cover, the ones they don&rsquo;t,
            and whether their level and location fit. You&rsquo;ll also see strong candidates who haven&rsquo;t applied.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/signup?role=employer" className="btn-tape !px-6 !py-3.5 text-base">Post a job</Link>
            <Link href="/signin?next=/employer" className="btn-line !px-6 !py-3.5 text-base">Sign in</Link>
          </div>
        </div>
        <ol className="self-end border-t border-ink">
          {[
            ["Set up your company", "Name, what you do and where. Two minutes."],
            ["Describe the role", "Name the tools and licenses you need. We read them into skills you can adjust."],
            ["Review ranked applicants", "Move people through review, interview and offer, and download resumes."],
          ].map(([t, d], i) => (
            <li key={t} className="grid grid-cols-[40px_1fr] gap-2 border-b border-ink/12 py-5">
              <span className="wide text-xl font-extrabold text-tape">{i + 1}</span>
              <span>
                <span className="block font-bold">{t}</span>
                <span className="text-[15px] text-muted">{d}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>

      <section className="mt-24 grid gap-px overflow-hidden rounded-xl border border-ink/15 bg-ink/15 md:grid-cols-3">
        {WHO.map(([seg, title, roles]) => (
          <div key={seg} className="bg-surface p-7">
            <p className="flex items-center gap-2 text-sm font-semibold text-muted">
              <SegmentMark segment={seg} /> {SEGMENT_LABEL[seg]}
            </p>
            <h2 className="mt-3 text-xl font-extrabold wide tracking-tight">{title}</h2>
            <ul className="mt-4 space-y-1.5 text-[15.5px]">
              {roles.map((r) => <li key={r}>{r}</li>)}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
