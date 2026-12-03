import Link from "next/link";
import type { ReactNode } from "react";
import type { MatchResult } from "@/lib/match";
import type { JobWithCompany } from "@/lib/queries";
import { SEGMENT_LABEL, ago, salary, WORKPLACE_LABEL } from "@/lib/format";
import { CompanyMark, CompanyName, Redactable, SkillTicks } from "./ui";

/* Wide containers get aligned columns; narrow ones stack. Keyed to the ledger's width, not the viewport. */
const WIDE = {
  marks: "@3xl:grid-cols-[44px_minmax(0,1fr)_170px_130px_120px]",
  plain: "@3xl:grid-cols-[minmax(0,1fr)_170px_130px_120px]",
};

/** "Remote, US" already says remote, so the workplace label would only repeat it. */
function workplaceNote(job: JobWithCompany) {
  const label = WORKPLACE_LABEL[job.workplace];
  return job.workplace === "remote" && /remote/i.test(job.location) ? null : label;
}

/**
 * A scannable ledger of roles: who, what, where, pay, age and fit.
 * Columns line up down the page so people can compare at a glance.
 * Without marks (company names hidden from visitors) the logo column is left out.
 */
export function JobLedger({ showScore, marks = true, children }: { showScore: boolean; marks?: boolean; children: ReactNode }) {
  return (
    <div className="@container">
      <div className={`hidden gap-x-6 border-b border-ink pb-2.5 text-[14px] text-muted @3xl:grid ${marks ? WIDE.marks : WIDE.plain}`}>
        {marks && <span />}
        <span>Role</span>
        <span>Location</span>
        <span>Pay</span>
        <span>{showScore ? "Your fit" : ""}</span>
      </div>
      <ul className="border-t border-ink @3xl:border-t-0">{children}</ul>
    </div>
  );
}

export function JobRow({ job, match, marks = true }: { job: JobWithCompany; match?: MatchResult; marks?: boolean }) {
  const pay = salary(job.salaryMin, job.salaryMax);
  const workplace = workplaceNote(job);
  const skillNote = match && match.matched.length + match.missing.length > 0
    ? match.missing.length === 0
      ? "You have every core skill."
      : `Missing ${match.missing.slice(0, 2).join(" and ")}${match.missing.length > 2 ? ` and ${match.missing.length - 2} more` : ""}.`
    : null;
  return (
    <li className="group relative border-b border-ink/12 transition-colors hover:bg-paper/70">
      <div
        className={`grid gap-x-4 gap-y-1.5 py-5 @3xl:items-center @3xl:gap-x-6 @3xl:px-0 ${
          marks ? `grid-cols-[44px_minmax(0,1fr)_auto] ${WIDE.marks}` : `grid-cols-[minmax(0,1fr)_auto] ${WIDE.plain}`
        }`}
      >
        {marks && <CompanyMark company={job.company} />}
        <div className="min-w-0">
          <Link
            href={`/jobs/${job.slug}`}
            className="text-[18px] leading-snug after:absolute after:inset-0 group-hover:text-brand"
          >
            <Redactable text={job.title} />
          </Link>
          <p className="mt-0.5 flex items-center gap-2.5 text-[14.5px] text-muted">
            <CompanyName company={job.company} className="truncate" />
            <span className="sr-only shrink-0 @5xl:not-sr-only">{SEGMENT_LABEL[job.segment]}</span>
          </p>
          {skillNote && <p className="mt-1.5 hidden max-w-[60ch] truncate text-[14px] text-ink/75 @xl:block">{skillNote}</p>}
        </div>

        {/* Narrow: one wrapping line of facts under the title, never broken inside a fact. */}
        <p className={`${marks ? "col-start-2" : "col-start-1"} flex flex-wrap gap-x-3 gap-y-0.5 text-[14.5px] text-muted @3xl:hidden`}>
          <span className="whitespace-nowrap">{job.location}</span>
          {workplace && <span className="whitespace-nowrap">{workplace}</span>}
          {pay && <span className="whitespace-nowrap text-ink tabular-nums">{pay}</span>}
          {!match && <span className="whitespace-nowrap">{ago(job.createdAt)}</span>}
        </p>
        <div className="hidden text-[15px] @3xl:block">
          <p className="truncate">{job.location}</p>
          <p className="text-muted">{WORKPLACE_LABEL[job.workplace]}</p>
        </div>
        <div className="hidden text-[15px] @3xl:block">
          <p className="tabular-nums">{pay ?? <span className="text-muted">Pay not listed</span>}</p>
          <p className="text-muted">{ago(job.createdAt)}</p>
        </div>

        {match ? (
          <div className={`${marks ? "col-start-3" : "col-start-2"} row-span-2 row-start-1 self-center text-right @3xl:col-start-auto @3xl:row-auto @3xl:text-left`}>
            <Fit match={match} />
          </div>
        ) : (
          <span className="hidden @3xl:block" />
        )}
      </div>
    </li>
  );
}

function Fit({ match }: { match: MatchResult }) {
  const strong = match.score >= 70;
  const of = match.matched.length + match.missing.length;
  return (
    <div aria-label={`${match.score}% fit`}>
      <p className={`text-[24px] leading-none tracking-[-0.02em] tabular-nums ${strong ? "text-brand" : ""}`}>
        {match.score}
        <span className="font-light opacity-60">%</span>
      </p>
      <div className="mt-2 hidden justify-end @md:flex @3xl:justify-start">
        <SkillTicks have={match.matched.length} of={of} />
      </div>
    </div>
  );
}
