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
    <>
      <div className="bg-ink text-white">
        <div className="mx-auto max-w-[1240px] px-5 pt-14 md:px-8">
          <h1 className="display text-[clamp(2.4rem,5vw,4rem)]">
            {sp.segment && SEGMENT_LABEL[sp.segment] ? `${SEGMENT_LABEL[sp.segment]} jobs` : "Jobs in real estate"}
          </h1>

          <form className="mt-10 grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_200px_170px_170px_auto]">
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
            <button className="btn-tape">Search</button>
          </form>

          <nav className="mt-10 flex gap-8 overflow-x-auto" aria-label="Segment">
            <Tab href={href({ segment: undefined })} active={!sp.segment}>All roles</Tab>
            {(["brokerage", "executive", "proptech"] as const).map((s) => (
              <Tab key={s} href={href({ segment: s })} active={sp.segment === s}>
                <SegmentMark segment={s} size={6} />
                {SEGMENT_LABEL[s]}
              </Tab>
            ))}
          </nav>
        </div>
      </div>

    <div className="mx-auto max-w-[1240px] px-5 pt-4 md:px-8">
      <div className="mt-8 mb-4 flex flex-wrap items-center justify-between gap-3 text-[15px]">
        <p className="text-muted">
          {jobs.length} {jobs.length === 1 ? "role" : "roles"}
          {hasResume && (sortByFit ? ", best fit first" : ", newest first")}
        </p>
        {hasResume ? (
          <div className="flex gap-4">
            <Link href={href({ sort: undefined })} className={`meta text-[11px] ${sortByFit ? "text-brand" : "text-muted hover:text-ink"}`}>Best fit</Link>
            <Link href={href({ sort: "new" })} className={`meta text-[11px] ${!sortByFit ? "text-brand" : "text-muted hover:text-ink"}`}>Newest</Link>
          </div>
        ) : (
          <p className="text-muted">
            <Link href={user ? "/me" : "/signup"} className="text-brand underline decoration-1 underline-offset-4">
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
    </>
  );
}

function Tab({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`meta inline-flex shrink-0 items-center gap-2.5 border-b-2 pb-4 text-[11px] ${
        active ? "border-brand text-white" : "border-transparent text-white/60 hover:text-white"
      }`}
    >
      {children}
    </Link>
  );
}
