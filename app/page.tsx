import Link from "next/link";
import { JobLedger, JobRow } from "@/components/job-row";
import { QuickMatch } from "@/components/quick-match";
import { SearchBar, SegmentMark, SkillTicks } from "@/components/ui";
import { SEGMENT_BLURB, SEGMENT_LABEL } from "@/lib/format";
import { currentUser } from "@/lib/auth";
import { listJobs, segmentCounts } from "@/lib/queries";

export const dynamic = "force-dynamic";

const POPULAR = [
  ["Transaction coordinator", "q=transaction+coordinator"],
  ["Managing broker", "q=managing+broker"],
  ["Escrow", "q=escrow"],
  ["Engineering", "q=engineer"],
  ["Remote", "workplace=remote"],
] as const;

export default async function Home() {
  const [jobs, counts, user] = await Promise.all([listJobs({}, 8), segmentCounts(), currentUser()]);
  const signedIn = !!user;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <>
      <section className="relative overflow-hidden bg-ink text-white">
        {/* The leg of the R in the MAVERIX wordmark: same angle, slimmer, drawn once on load. */}
        <svg
          aria-hidden
          viewBox="0 0 77.1 99.62"
          preserveAspectRatio="xMidYMid meet"
          className="leg-draw pointer-events-none absolute top-0 right-[-12%] h-full max-lg:hidden"
          style={{ aspectRatio: "77.1 / 99.62" }}
        >
          <polygon points="0 0 6 0 77.1 99.62 71.1 99.62" fill="#b72537" />
        </svg>

        <div className="relative mx-auto grid max-w-[1240px] gap-14 px-5 pt-20 pb-24 md:px-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-20 lg:pt-24 lg:pb-28">
          <div>
            <p className="text-[19px] text-white/80">More roles. Less noise.</p>
            <h1 className="display mt-5 text-[clamp(2.6rem,5.6vw,4.9rem)]">
              Real estate hiring, from the front desk to the corner office.
            </h1>
            <p className="mt-8 max-w-[34rem] text-[18px] leading-[1.6] text-white/70">
              Brokerages, real estate executives and proptech teams post their openings here. Create your profile and every
              role is ranked by how well you fit it, with the reasons spelled out.
            </p>
            <div className="mt-10 max-w-2xl">
              <SearchBar idPrefix="home" />
              <div className="mt-4 flex flex-wrap items-center gap-x-1 gap-y-2 text-[14px]">
                <span className="mr-2 text-white/50">Popular:</span>
                {POPULAR.map(([label, query]) => (
                  <Link
                    key={label}
                    href={`/jobs?${query}`}
                    className="border border-white/15 px-3 py-1.5 text-white/80 transition-colors hover:border-white hover:text-white"
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
          <div className="lg:pt-10">
            <QuickMatch />
          </div>
        </div>
      </section>

      <section className="bg-oxblood text-white" aria-label="Browse by segment">
        <div className="mx-auto grid max-w-[1240px] md:grid-cols-3">
          {(["brokerage", "executive", "proptech"] as const).map((s, i) => (
            <div key={s} className={`px-5 py-14 md:px-8 ${i > 0 ? "border-t border-white/12 md:border-t-0 md:border-l" : ""}`}>
              <p className="flex items-center gap-3 text-[26px] leading-tight">
                <SegmentMark segment={s} size={9} />
                {SEGMENT_LABEL[s]}
              </p>
              <p className="mt-4 max-w-[36ch] text-[15.5px] leading-relaxed text-white/65">{SEGMENT_BLURB[s]}</p>
              <Link href={`/jobs?segment=${s}`} className="link-rule mt-8 text-white">
                {counts[s] ?? 0} open {counts[s] === 1 ? "role" : "roles"}
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1240px] px-5 pt-24 md:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="display text-[clamp(2rem,3.6vw,2.9rem)]">Latest roles</h2>
            {!signedIn && (
              <p className="mt-2 text-[15px] text-muted">
                <Link href="/signin" className="text-ink underline underline-offset-4 hover:text-brand">Sign in</Link> to see who&rsquo;s hiring.
              </p>
            )}
          </div>
          <Link href="/jobs" className="link-rule">All {total} jobs</Link>
        </div>
        <JobLedger showScore={false}>
          {jobs.map((j) => (
            <JobRow key={j.id} job={j} />
          ))}
        </JobLedger>
      </section>

      <section className="mx-auto mt-28 max-w-[1240px] px-5 md:px-8">
        <div className="grid gap-12 bg-paper px-6 py-14 md:px-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <h2 className="display text-[clamp(2rem,3.6vw,2.9rem)]">How the fit score reads you</h2>
            <div className="mt-10 max-w-sm border-t border-ink pt-5" aria-hidden>
              <div className="flex items-baseline justify-between">
                <span className="text-[17px]">Escrow Officer</span>
                <span className="text-[34px] leading-none tracking-[-0.02em] text-brand tabular-nums">
                  86<span className="text-[16px]">%</span>
                </span>
              </div>
              <div className="mt-3">
                <SkillTicks have={5} of={6} />
              </div>
              <p className="mt-3 text-[14px] text-muted">Covers 5 of 6 core skills, including escrow and closing, notary and title and settlement.</p>
            </div>
          </div>
          <div className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
            <div>
              <h3 className="text-[18px]">It speaks real estate</h3>
              <p className="mt-2 leading-relaxed text-muted">
                It knows SkySlope from Salesforce, a designated broker from a licensed agent, and what &ldquo;owned the
                P&amp;L across 12 offices&rdquo; means. More than 70 real estate skills, plus the tools that go with them.
              </p>
            </div>
            <div>
              <h3 className="text-[18px]">Half the score is skills</h3>
              <p className="mt-2 leading-relaxed text-muted">
                The rest weighs how closely your experience reads like the posting, whether your level fits the role, and
                where you can work.
              </p>
            </div>
            <div>
              <h3 className="text-[18px]">You see the reasons</h3>
              <p className="mt-2 leading-relaxed text-muted">
                Every score lists the skills you cover and the ones you&rsquo;re missing, so you know what to add to your
                profile, or what to ask about.
              </p>
            </div>
            <div>
              <h3 className="text-[18px]">Employers see it too</h3>
              <p className="mt-2 leading-relaxed text-muted">
                Applicants arrive ranked. Hiring teams can also find strong matches who haven&rsquo;t applied yet, if
                those candidates have chosen to be visible.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-28 max-w-[1240px] px-5 md:px-8">
        <div className="grid items-end gap-10 border-t border-ink pt-12 md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="display max-w-3xl text-[clamp(2rem,3.6vw,2.9rem)]">
              Hiring at a brokerage or proptech company? Post a role in about five minutes.
            </h2>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-muted">
              You&rsquo;ll see applicants ranked by fit, and qualified people who haven&rsquo;t applied yet.
            </p>
          </div>
          <Link href="/signup?role=employer" className="btn-tape">Post a job</Link>
        </div>
      </section>
    </>
  );
}
