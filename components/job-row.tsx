import Link from "next/link";
import type { JobWithCompany } from "@/lib/queries";
import { ago, salary, WORKPLACE_LABEL } from "@/lib/format";
import { CompanyMark, ScoreTape, SegmentMark } from "./ui";

/**
 * One listing in a scannable ledger: who, what, where, pay, age, and fit.
 * Columns line up down the page so people can compare at a glance.
 */
export function JobRow({ job, score }: { job: JobWithCompany; score?: number }) {
  const pay = salary(job.salaryMin, job.salaryMax);
  return (
    <li className="group relative border-b border-ink/12">
      <div className="grid grid-cols-[44px_1fr] gap-x-4 gap-y-2 py-5 md:grid-cols-[44px_minmax(0,1fr)_170px_120px_92px] md:items-center md:gap-x-6">
        <CompanyMark company={job.company} />
        <div className="min-w-0">
          <Link
            href={`/jobs/${job.slug}`}
            className="text-[17px] leading-snug font-bold after:absolute after:inset-0 group-hover:underline group-hover:decoration-tape group-hover:decoration-2 group-hover:underline-offset-4"
          >
            {job.title}
          </Link>
          <p className="mt-0.5 flex items-center gap-2 text-[15px] text-muted">
            <SegmentMark segment={job.segment} size={8} />
            <span className="truncate">{job.company.name}</span>
          </p>
        </div>
        <div className="col-start-2 text-[15px] md:col-start-auto">
          <p className="truncate">{job.location}</p>
          <p className="text-muted">{WORKPLACE_LABEL[job.workplace]}</p>
        </div>
        <div className="col-start-2 flex gap-4 text-[15px] md:col-start-auto md:block">
          <p className="font-semibold tabular-nums">{pay ?? <span className="font-normal text-muted">Pay not listed</span>}</p>
          <p className="text-muted">{ago(job.createdAt)}</p>
        </div>
        <div className="col-start-2 md:col-start-auto">
          {score !== undefined ? <ScoreTape score={score} compact /> : null}
        </div>
      </div>
    </li>
  );
}

export function JobLedgerHead({ showScore }: { showScore: boolean }) {
  return (
    <div className="hidden grid-cols-[44px_minmax(0,1fr)_170px_120px_92px] gap-x-6 border-b border-ink pb-2 text-sm font-semibold text-muted md:grid">
      <span />
      <span>Role</span>
      <span>Location</span>
      <span>Pay and posted</span>
      <span>{showScore ? "Your fit" : ""}</span>
    </div>
  );
}
