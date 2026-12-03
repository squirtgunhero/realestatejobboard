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
    <>
    <section className="bg-ink text-white">
      <div className="mx-auto grid max-w-[1240px] gap-14 px-5 pt-20 pb-24 md:px-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:pt-28">
        <div>
          <p className="meta text-brand">For employers</p>
          <h1 className="display mt-6 text-[clamp(2.6rem,6vw,5rem)]">Find people who already know how real estate works.</h1>
          <p className="mt-8 max-w-xl text-[18px] leading-[1.6] text-white/70">
            Every applicant arrives with a fit score against your role: the skills they cover, the ones they don&rsquo;t,
            and whether their level and location fit. You&rsquo;ll also see strong candidates who haven&rsquo;t applied.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/signup?role=employer" className="btn-tape">Post a job</Link>
            <Link href="/signin?next=/employer" className="btn-line text-white">Sign in</Link>
          </div>
        </div>
        <ol className="self-end border-t border-white/30">
          {[
            ["Set up your company", "Name, what you do and where. Two minutes."],
            ["Describe the role", "Name the tools and licenses you need. We read them into skills you can adjust."],
            ["Review ranked applicants", "Move people through review, interview and offer, and download resumes."],
          ].map(([t, d], i) => (
            <li key={t} className="grid grid-cols-[44px_1fr] gap-2 border-b border-white/12 py-6">
              <span className="text-[22px] leading-none text-brand">{i + 1}</span>
              <span>
                <span className="block text-[17px]">{t}</span>
                <span className="mt-1 block text-[15px] leading-relaxed text-white/60">{d}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>

    <div className="mx-auto max-w-[1240px] px-5 md:px-8">
      <section className="mt-20 grid gap-px border border-line bg-line md:grid-cols-3">
        {WHO.map(([seg, title, roles]) => (
          <div key={seg} className="bg-surface p-7">
            <p className="meta flex items-center gap-2.5 text-[11px] text-brand">
              <SegmentMark segment={seg} /> {SEGMENT_LABEL[seg]}
            </p>
            <h2 className="mt-3 text-xl">{title}</h2>
            <ul className="mt-4 space-y-1.5 text-[15.5px]">
              {roles.map((r) => <li key={r}>{r}</li>)}
            </ul>
          </div>
        ))}
      </section>
    </div>
    </>
  );
}
