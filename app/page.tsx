import Link from "next/link";
import { JobLedger, JobRow } from "@/components/job-row";
import { QuickMatch } from "@/components/quick-match";
import { Redactable, SearchBar } from "@/components/ui";
import { SEGMENT_LABEL } from "@/lib/format";
import { currentUser } from "@/lib/auth";
import { listJobs, segmentCounts } from "@/lib/queries";

export const dynamic = "force-dynamic";

/** A worked example of the score, matching the weights in lib/match (50/25/15/10). */
const SCORE_PARTS = [
  ["Skills", "5 of 6 core skills, including escrow and closing, and notary", 42, 50],
  ["Resume language", "Reads much like the posting", 19, 25],
  ["Level", "Senior, and so is the role", 15, 15],
  ["Location", "Lives near Scottsdale, where the role is", 10, 10],
] as const;

const POPULAR = [
  ["Transaction coordinator", "q=transaction+coordinator"],
  ["Managing broker", "q=managing+broker"],
  ["Escrow", "q=escrow"],
  ["Engineering", "q=engineer"],
  ["Remote", "workplace=remote"],
] as const;

export default async function Home() {
  const [all, counts, user] = await Promise.all([listJobs(), segmentCounts(), currentUser()]);
  const jobs = all.slice(0, 8);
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
                <span className="mr-2 text-white/65">Popular:</span>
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
        <ul className="mx-auto max-w-[1240px] px-5 py-6 md:px-8">
          {(["brokerage", "executive", "proptech"] as const).map((s) => {
            const titles = [...new Set(all.filter((j) => j.segment === s).map((j) => j.title))];
            return (
              <li key={s} className="border-b border-white/12 last:border-b-0">
                <Link
                  href={`/jobs?segment=${s}`}
                  className="group grid gap-x-10 gap-y-1.5 py-6 md:grid-cols-[240px_minmax(0,1fr)_auto] md:items-baseline"
                >
                  <span className="text-[24px] leading-tight group-hover:text-brand">{SEGMENT_LABEL[s]}</span>
                  <span className="line-clamp-2 text-[16px] leading-relaxed text-white/60">
                    {titles.slice(0, 5).map((t, i) => (
                      <span key={t}>
                        {i > 0 && <span className="text-white/30"> / </span>}
                        <Redactable text={t} />
                      </span>
                    ))}
                    {titles.length > 5 && <span className="text-white/65"> and {titles.length - 5} more</span>}
                  </span>
                  <span className="text-[16px] whitespace-nowrap text-white/80 tabular-nums group-hover:text-white">
                    {counts[s] ?? 0} open {counts[s] === 1 ? "role" : "roles"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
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
        <JobLedger showScore={false} marks={jobs.some((j) => !j.company.hidden)}>
          {jobs.map((j) => (
            <JobRow key={j.id} job={j} marks={jobs.some((x) => !x.company.hidden)} />
          ))}
        </JobLedger>
      </section>

      <section className="mx-auto mt-28 max-w-[1240px] px-5 md:px-8">
        <div className="grid gap-12 bg-paper px-6 py-14 md:px-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
          <div>
            <h2 className="display text-[clamp(2rem,3.6vw,2.9rem)]">How a fit score adds up</h2>
            <p className="mt-5 max-w-[42ch] text-[17px] leading-relaxed text-ink/80">
              It reads your resume the way a hiring manager in real estate would. It knows SkySlope from Salesforce and a
              designated broker from a licensed agent, and it shows its working, so you know what to add or what to ask about.
            </p>
            <p className="mt-4 max-w-[42ch] text-[17px] leading-relaxed text-ink/80">
              Employers see the same score on every applicant.
            </p>
          </div>
          <div>
            <div className="flex items-baseline justify-between border-b border-ink pb-4">
              <p className="text-[19px]">
                Escrow Officer <span className="text-muted">for a candidate in Phoenix</span>
              </p>
              <p className="text-[40px] leading-none tracking-[-0.02em] text-brand tabular-nums">
                86<span className="font-light opacity-60">%</span>
              </p>
            </div>
            <table className="w-full text-left text-[16px]">
              <caption className="sr-only">How the 86% fit score is made up</caption>
              <thead className="sr-only">
                <tr><th>Part</th><th>What it found</th><th>Points</th></tr>
              </thead>
              <tbody>
                {SCORE_PARTS.map(([part, found, got, of]) => (
                  <tr key={part} className="border-b border-ink/10 align-baseline">
                    <th scope="row" className="w-[34%] py-3.5 pr-4 font-normal">{part}</th>
                    <td className="py-3.5 pr-4 text-muted">{found}</td>
                    <td className="py-3.5 text-right whitespace-nowrap tabular-nums">
                      {got} <span className="text-muted">of {of}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-28 max-w-[1240px] px-5 md:px-8">
        <div className="grid items-end gap-10 border-t border-ink pt-12 md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="display max-w-3xl text-[clamp(2rem,3.6vw,2.9rem)]">
              Hiring at a brokerage or proptech company? Post a role in about five minutes.
            </h2>
            <p className="mt-5 max-w-3xl text-[17px] leading-relaxed text-muted">
              You&rsquo;ll see applicants ranked by fit, and qualified people who haven&rsquo;t applied yet.
            </p>
          </div>
          <Link href="/signup?role=employer" className="btn-tape">Post a job</Link>
        </div>
      </section>
    </>
  );
}
