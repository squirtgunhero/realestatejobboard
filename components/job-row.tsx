import Link from "next/link";
import type { ReactNode } from "react";
import type { MatchResult } from "@/lib/match";
import type { JobWithCompany } from "@/lib/queries";
import { SEGMENT_LABEL, ago, salary, WORKPLACE_LABEL } from "@/lib/format";
import { CompanyMark, CompanyName, Redactable, SegmentMark, SkillTicks } from "./ui";

/* Wide containers get aligned columns; narrow ones stack. Keyed to the ledger's width, not the viewport. */
const COLS = "@3xl:grid-cols-[44px_minmax(0,1fr)_170px_130px_120px]";

/**
 * A scannable ledger of roles: who, what, where, pay, age and fit.
 * Columns line up down the page so people can compare at a glance.
 */
export function JobLedger({ showScore, children }: { showScore: boolean; children: ReactNode }) {
  return (
    <div className="@container">
      <div className={`meta hidden gap-x-6 border-b border-ink pb-3 text-[11px] text-muted @3xl:grid ${COLS}`}>
        <span />
        <span>Role</span>
        <span>Location</span>
        <span>Pay</span>
        <span>{showScore ? "Your fit" : ""}</span>
      </div>
      <ul className="border-t border-ink @3xl:border-t-0">{children}</ul>
    </div>
  );
}

export function JobRow({ job, match }: { job: JobWithCompany; match?: MatchResult }) {
  const pay = salary(job.salaryMin, job.salaryMax);
  const lead = match?.reasons[0];
  return (
    <li className="group relative border-b border-ink/12 transition-colors hover:bg-paper/70">
      <div className={`grid grid-cols-[44px_minmax(0,1fr)_auto] gap-x-4 gap-y-1.5 py-5 @3xl:items-center @3xl:gap-x-6 @3xl:px-0 ${COLS}`}>
        <CompanyMark company={job.company} />
        <div className="min-w-0">
          <Link
            href={`/jobs/${job.slug}`}
            className="text-[18px] leading-snug after:absolute after:inset-0 group-hover:text-brand"
          >
            <Redactable text={job.title} />
          </Link>
          <p className="mt-0.5 flex items-center gap-2.5 text-[14.5px] text-muted">
            <CompanyName company={job.company} className="truncate" />
            <span className="inline-flex shrink-0 items-center gap-1.5" title={SEGMENT_LABEL[job.segment]}>
              <SegmentMark segment={job.segment} size={6} />
              <span className="sr-only @5xl:not-sr-only">{SEGMENT_LABEL[job.segment]}</span>
            </span>
          </p>
          {lead && <p className="mt-1.5 hidden max-w-[60ch] truncate text-[13.5px] text-ink/70 @xl:block">{lead}</p>}
        </div>

        {/* Narrow: one line of facts under the title. Wide: two aligned columns. */}
        <p className="col-start-2 text-[14.5px] text-muted @3xl:hidden">
          {job.location}, {WORKPLACE_LABEL[job.workplace].toLowerCase()}
          {pay && <span className="whitespace-nowrap text-ink"> &nbsp;{pay}</span>}
        </p>
        <div className="hidden text-[15px] @3xl:block">
          <p className="truncate">{job.location}</p>
          <p className="text-muted">{WORKPLACE_LABEL[job.workplace]}</p>
        </div>
        <div className="hidden text-[15px] @3xl:block">
          <p className="tabular-nums">{pay ?? <span className="text-muted">Pay not listed</span>}</p>
          <p className="text-muted">{ago(job.createdAt)}</p>
        </div>

        <div className="col-start-3 row-span-2 row-start-1 self-center text-right @3xl:col-start-auto @3xl:row-auto @3xl:text-left">
          {match ? <Fit match={match} /> : <span className="text-[13px] text-muted @3xl:hidden">{ago(job.createdAt)}</span>}
        </div>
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
        <span className="text-[13px]">%</span>
      </p>
      <div className="mt-2.5 hidden justify-end @md:flex @3xl:justify-start">
        <SkillTicks have={match.matched.length} of={of} />
      </div>
    </div>
  );
}
