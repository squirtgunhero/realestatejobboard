import Link from "next/link";
import { JobLedgerHead, JobRow } from "@/components/job-row";
import { QuickMatch } from "@/components/quick-match";
import { SegmentMark } from "@/components/ui";
import { SEGMENT_BLURB, SEGMENT_LABEL } from "@/lib/format";
import { listJobs, segmentCounts } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [jobs, counts] = await Promise.all([listJobs({}, 8), segmentCounts()]);

  return (
    <>
      <section className="mx-auto grid max-w-[1240px] gap-12 px-5 pt-14 pb-20 md:px-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-16 lg:pt-20">
        <div>
          <h1 className="display text-[clamp(2.7rem,6.6vw,5.6rem)]">
            Real estate hiring, from the front desk to the corner office.
          </h1>
          <p className="mt-7 max-w-[34rem] text-[19px] leading-[1.55] text-ink/80">
            Brokerages, real estate executives and proptech teams post their openings here. Create your profile and every
            role is ranked by how well you fit it, with the reasons spelled out.
          </p>
          <form action="/jobs" className="mt-9 flex max-w-xl flex-col gap-2 sm:flex-row">
            <label htmlFor="home-q" className="sr-only">Search roles</label>
            <input id="home-q" name="q" placeholder="Title, skill or company" className="field !py-3 sm:flex-1" />
            <label htmlFor="home-loc" className="sr-only">Location</label>
            <input id="home-loc" name="location" placeholder="City or state" className="field !py-3 sm:w-44" />
            <button className="btn-ink !py-3">Search jobs</button>
          </form>
        </div>
        <div className="lg:pt-3">
          <QuickMatch />
        </div>
      </section>

      <section className="border-y border-ink/12 bg-surface/60" aria-label="Browse by segment">
        <div className="mx-auto grid max-w-[1240px] md:grid-cols-3">
          {(["brokerage", "executive", "proptech"] as const).map((s, i) => (
            <Link
              key={s}
              href={`/jobs?segment=${s}`}
              className={`group block px-5 py-9 md:px-8 ${i > 0 ? "border-t border-ink/12 md:border-t-0 md:border-l" : ""}`}
            >
              <div className="flex items-center gap-3">
                <SegmentMark segment={s} size={14} />
                <h2 className="wide text-[22px] font-extrabold tracking-[-0.02em] group-hover:underline group-hover:decoration-tape group-hover:decoration-2 group-hover:underline-offset-[6px]">
                  {SEGMENT_LABEL[s]}
                </h2>
              </div>
              <p className="mt-3 max-w-[36ch] text-[15.5px] leading-relaxed text-muted">{SEGMENT_BLURB[s]}</p>
              <p className="mt-5 text-[15px] font-semibold">
                {counts[s] ?? 0} open {counts[s] === 1 ? "role" : "roles"}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-5 pt-20 md:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="display text-[clamp(1.9rem,3.6vw,2.8rem)]">Latest roles</h2>
          <Link href="/jobs" className="pb-1 font-semibold underline decoration-ink/30 underline-offset-4 hover:decoration-tape">
            All jobs
          </Link>
        </div>
        <JobLedgerHead showScore={false} />
        <ul>
          {jobs.map((j) => (
            <JobRow key={j.id} job={j} />
          ))}
        </ul>
      </section>

      <section className="mx-auto mt-24 max-w-[1240px] px-5 md:px-8">
        <div className="grid gap-10 border-t border-ink pt-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <h2 className="display text-[clamp(1.9rem,3.6vw,2.8rem)]">How the match score works</h2>
          <div className="grid gap-8 sm:grid-cols-2">
            <div>
              <h3 className="text-[17px] font-bold">It reads like a recruiter in this industry</h3>
              <p className="mt-2 leading-relaxed text-muted">
                We know SkySlope from Salesforce, a designated broker from a licensed agent, and what &ldquo;owned the
                P&amp;L across 12 offices&rdquo; means. More than 70 real estate skills, plus the tools that go with them.
              </p>
            </div>
            <div>
              <h3 className="text-[17px] font-bold">Half the score is skills</h3>
              <p className="mt-2 leading-relaxed text-muted">
                The rest weighs how closely your experience reads like the posting, whether your level fits the role, and
                where you can work.
              </p>
            </div>
            <div>
              <h3 className="text-[17px] font-bold">You see the reasons</h3>
              <p className="mt-2 leading-relaxed text-muted">
                Every score lists the skills you cover and the ones you&rsquo;re missing, so you know what to put on
                your resume, or what to ask about.
              </p>
            </div>
            <div>
              <h3 className="text-[17px] font-bold">Employers see it too</h3>
              <p className="mt-2 leading-relaxed text-muted">
                Applicants arrive ranked. Hiring teams can also find strong matches who haven&rsquo;t applied yet, if
                those candidates have chosen to be visible.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-24 max-w-[1240px] px-5 md:px-8">
        <div className="grid items-center gap-8 rounded-xl bg-ink px-7 py-12 text-paper md:grid-cols-[1fr_auto] md:px-12">
          <div>
            <h2 className="display text-[clamp(1.9rem,3.6vw,2.8rem)]">Hiring at a brokerage or proptech company?</h2>
            <p className="mt-4 max-w-xl text-[17px] text-paper/75">
              Post a role in about five minutes. You&rsquo;ll see applicants ranked by fit, and qualified people who
              haven&rsquo;t applied yet.
            </p>
          </div>
          <Link href="/signup?role=employer" className="btn-tape !px-6 !py-3.5 text-base">
            Post a job
          </Link>
        </div>
      </section>
    </>
  );
}
