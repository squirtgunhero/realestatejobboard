import type { Metadata } from "next";
import Link from "next/link";
import { JobLedgerHead, JobRow } from "@/components/job-row";
import { Empty, SegmentMark } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { SEGMENT_LABEL, SENIORITY_LABEL, WORKPLACE_LABEL } from "@/lib/format";
import { getProfile, listJobs, matchesFor } from "@/lib/queries";

export const metadata: Metadata = { title: "Jobs" };

type SP = { q?: string; segment?: string; workplace?: string; seniority?: string; location?: string; sort?: string };

export default async function JobsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const user = await currentUser();
  const profile = user?.role === "candidate" ? await getProfile(user.id) : null;
  const hasResume = !!profile?.resumeText;

  const jobs = await listJobs(sp);
  const scores = hasResume ? await matchesFor(profile!) : null;
  const sortByFit = hasResume && sp.sort !== "new";
  if (sortByFit && scores) jobs.sort((a, b) => (scores.get(b.id)?.score ?? 0) - (scores.get(a.id)?.score ?? 0));

  const href = (patch: Partial<SP>) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...patch })) if (v) next.set(k, v);
    const s = next.toString();
    return s ? `/jobs?${s}` : "/jobs";
  };

  return (
    <div className="mx-auto max-w-[1240px] px-5 pt-12 md:px-8">
      <h1 className="display text-[clamp(2.4rem,5vw,3.8rem)]">
        {sp.segment && SEGMENT_LABEL[sp.segment] ? `${SEGMENT_LABEL[sp.segment]} jobs` : "Jobs in real estate"}
      </h1>

      <nav className="mt-7 flex flex-wrap gap-2" aria-label="Segment">
        <Chip href={href({ segment: undefined })} active={!sp.segment}>All</Chip>
        {(["brokerage", "executive", "proptech"] as const).map((s) => (
          <Chip key={s} href={href({ segment: s })} active={sp.segment === s}>
            <SegmentMark segment={s} size={9} />
            {SEGMENT_LABEL[s]}
          </Chip>
        ))}
      </nav>

      <form className="mt-5 grid gap-2 border-b border-ink/12 pb-8 sm:grid-cols-2 lg:grid-cols-[1fr_200px_160px_160px_auto]">
        {sp.segment && <input type="hidden" name="segment" value={sp.segment} />}
        <label className="sr-only" htmlFor="f-q">Keywords</label>
        <input id="f-q" name="q" defaultValue={sp.q} placeholder="Title, skill or company" className="field" />
        <label className="sr-only" htmlFor="f-loc">Location</label>
        <input id="f-loc" name="location" defaultValue={sp.location} placeholder="City or state" className="field" />
        <label className="sr-only" htmlFor="f-wp">Workplace</label>
        <select id="f-wp" name="workplace" defaultValue={sp.workplace ?? ""} className="field">
          <option value="">Any workplace</option>
          {Object.entries(WORKPLACE_LABEL).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
        <label className="sr-only" htmlFor="f-lvl">Level</label>
        <select id="f-lvl" name="seniority" defaultValue={sp.seniority ?? ""} className="field">
          <option value="">Any level</option>
          {Object.entries(SENIORITY_LABEL).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
        <button className="btn-ink">Search</button>
      </form>

      <div className="mt-6 mb-3 flex flex-wrap items-center justify-between gap-3 text-[15px]">
        <p className="text-muted">
          {jobs.length} {jobs.length === 1 ? "role" : "roles"}
          {hasResume && (sortByFit ? ", best fit first" : ", newest first")}
        </p>
        {hasResume ? (
          <div className="flex gap-4">
            <Link href={href({ sort: undefined })} className={sortByFit ? "font-semibold" : "text-muted hover:text-ink"}>Best fit</Link>
            <Link href={href({ sort: "new" })} className={!sortByFit ? "font-semibold" : "text-muted hover:text-ink"}>Newest</Link>
          </div>
        ) : (
          <p className="text-muted">
            <Link href={user ? "/me" : "/signup"} className="font-semibold text-ink underline decoration-tape decoration-2 underline-offset-4">
              Create your profile
            </Link>{" "}
            to see your fit for each role.
          </p>
        )}
      </div>

      {jobs.length ? (
        <>
          <JobLedgerHead showScore={hasResume} />
          <ul>
            {jobs.map((j) => (
              <JobRow key={j.id} job={j} score={scores?.get(j.id)?.score} />
            ))}
          </ul>
        </>
      ) : (
        <Empty title="No roles match those filters" action={<Link href="/jobs" className="btn-line">Clear filters</Link>}>
          Try a broader location, or search by skill instead of title.
        </Empty>
      )}
    </div>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-[15px] font-medium ${
        active ? "border-ink bg-ink text-paper" : "border-ink/20 hover:border-ink"
      }`}
    >
      {children}
    </Link>
  );
}
