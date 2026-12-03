import Link from "next/link";
import type { JobWithCompany } from "@/lib/queries";
import { SEGMENT_LABEL, ago, salary, WORKPLACE_LABEL } from "@/lib/format";
import { CompanyMark, ScoreTape, SegmentMark } from "./ui";

const COLS = "md:grid-cols-[44px_minmax(0,1fr)_180px_130px_96px]";

/**
 * One listing in a scannable ledger: who, what, where, pay, age, and fit.
 * Columns line up down the page so people can compare at a glance.
 */
export function JobRow({ job, score }: { job: JobWithCompany; score?: number }) {
  const pay = salary(job.salaryMin, job.salaryMax);
  return (
    <li className="group @container relative border-b border-ink/12">
      <div className={`grid grid-cols-[44px_1fr] gap-x-5 gap-y-2 py-6 md:items-center md:gap-x-7 ${COLS}`}>
        <CompanyMark company={job.company} />
        <div className="min-w-0">
          <Link href={`/jobs/${job.slug}`} className="text-[19px] leading-snug after:absolute after:inset-0 group-hover:text-brand">
            {job.title}
          </Link>
          <p className="mt-1 flex items-center gap-2.5 text-[14.5px] text-muted">
            <span className="truncate">{job.company.name}</span>
            <span aria-hidden className="hidden text-ink/25 @3xl:inline">/</span>
            <span className="inline-flex shrink-0 items-center gap-1.5" title={SEGMENT_LABEL[job.segment]}>
              <SegmentMark segment={job.segment} size={6} />
              <span className="sr-only @3xl:not-sr-only">{SEGMENT_LABEL[job.segment]}</span>
            </span>
          </p>
        </div>
        <div className="col-start-2 text-[15px] md:col-start-auto">
          <p className="truncate">{job.location}</p>
          <p className="text-muted">{WORKPLACE_LABEL[job.workplace]}</p>
        </div>
        <div className="col-start-2 flex gap-4 text-[15px] md:col-start-auto md:block">
          <p className="tabular-nums">{pay ?? <span className="text-muted">Pay not listed</span>}</p>
          <p className="text-muted">{ago(job.createdAt)}</p>
        </div>
        <div className="col-start-2 md:col-start-auto">{score !== undefined ? <ScoreTape score={score} compact /> : null}</div>
      </div>
    </li>
  );
}

export function JobLedgerHead({ showScore }: { showScore: boolean }) {
  return (
    <div className={`meta hidden gap-x-7 border-b border-ink pb-3 text-[11px] text-muted md:grid ${COLS}`}>
      <span />
      <span>Role</span>
      <span>Location</span>
      <span>Pay</span>
      <span>{showScore ? "Your fit" : ""}</span>
    </div>
  );
}
