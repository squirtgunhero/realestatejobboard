import type { Metadata } from "next";
import Link from "next/link";
import { JobLedger, JobRow } from "@/components/job-row";
import { FilterSelect } from "@/components/nav";
import { Empty, SearchBar } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { SEGMENT_LABEL, SENIORITY_LABEL, WORKPLACE_LABEL } from "@/lib/format";
import { getProfile, listJobs, matchesFor, segmentCounts } from "@/lib/queries";

export const metadata: Metadata = { title: "Jobs" };

type SP = { q?: string; segment?: string; workplace?: string; seniority?: string; location?: string; sort?: string };

export default async function JobsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const user = await currentUser();
  const profile = user?.role === "candidate" ? await getProfile(user.id) : null;
  const hasResume = !!profile?.resumeText;

  const [jobs, counts] = await Promise.all([listJobs(sp), segmentCounts()]);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const scores = hasResume ? await matchesFor(profile!) : null;
  const sortByFit = hasResume && sp.sort !== "new";
  if (sortByFit && scores) jobs.sort((a, b) => (scores.get(b.id)?.score ?? 0) - (scores.get(a.id)?.score ?? 0));

  const href = (patch: Partial<SP>) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...patch })) if (v) next.set(k, v);
    const s = next.toString();
    return s ? `/jobs?${s}` : "/jobs";
  };
  const chips: [string, Partial<SP>][] = [];
  if (sp.q) chips.push([`\u201c${sp.q}\u201d`, { q: undefined }]);
  if (sp.location) chips.push([sp.location, { location: undefined }]);
  if (sp.workplace && WORKPLACE_LABEL[sp.workplace]) chips.push([WORKPLACE_LABEL[sp.workplace], { workplace: undefined }]);
  if (sp.seniority && SENIORITY_LABEL[sp.seniority]) chips.push([SENIORITY_LABEL[sp.seniority], { seniority: undefined }]);

  return (
    <>
      <div className="bg-ink text-white">
        <div className="mx-auto max-w-[1240px] px-5 pt-12 md:px-8">
          <h1 className="display text-[clamp(2.3rem,4.6vw,3.6rem)]">
            {sp.segment && SEGMENT_LABEL[sp.segment] ? `${SEGMENT_LABEL[sp.segment]} jobs` : "Jobs in real estate"}
          </h1>

          <div className="mt-8">
            <SearchBar q={sp.q} location={sp.location} idPrefix="f" size="md" hidden={{ segment: sp.segment, workplace: sp.workplace, seniority: sp.seniority, sort: sp.sort }} />
          </div>

          <nav className="mt-8 flex gap-8 overflow-x-auto pr-12 [mask-image:linear-gradient(to_right,black_80%,transparent)] sm:pr-0 sm:[mask-image:none]" aria-label="Segment">
            <Tab href={href({ segment: undefined })} active={!sp.segment} count={total}>All roles</Tab>
            {(["brokerage", "executive", "proptech"] as const).map((s) => (
              <Tab key={s} href={href({ segment: s })} active={sp.segment === s} count={counts[s] ?? 0}>
                {SEGMENT_LABEL[s]}
              </Tab>
            ))}
          </nav>
        </div>
      </div>

    <div className="mx-auto max-w-[1240px] px-5 pt-4 md:px-8">
      <form className="mt-6 mb-5 flex flex-wrap items-center gap-x-3 gap-y-3">
        {(["q", "location", "segment", "sort"] as const).map((k) => sp[k] ? <input key={k} type="hidden" name={k} value={sp[k]} /> : null)}
        <label className="sr-only" htmlFor="f-wp">Workplace</label>
        <FilterSelect id="f-wp" name="workplace" defaultValue={sp.workplace ?? ""} className="pill-select">
          <option value="">Any workplace</option>
          {Object.entries(WORKPLACE_LABEL).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </FilterSelect>
        <label className="sr-only" htmlFor="f-lvl">Level</label>
        <FilterSelect id="f-lvl" name="seniority" defaultValue={sp.seniority ?? ""} className="pill-select">
          <option value="">Any level</option>
          {Object.entries(SENIORITY_LABEL).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </FilterSelect>
        <noscript><button className="btn-line !py-2">Apply</button></noscript>
        {chips.map(([label, patch]) => (
          <Link key={label} href={href(patch)} className="inline-flex items-center gap-2 bg-ink py-2 pr-3 pl-3.5 text-[14px] text-white hover:bg-brand" aria-label={`Remove filter: ${label}`}>
            {label}
            <svg aria-hidden width="9" height="9" viewBox="0 0 10 10"><path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.4" /></svg>
          </Link>
        ))}
        {chips.length > 1 && <Link href={href({ q: undefined, location: undefined, workplace: undefined, seniority: undefined })} className="text-[14px] text-muted underline underline-offset-4 hover:text-ink">Clear all</Link>}
      </form>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-[15px]">
        <p className="text-muted">
          <span className="text-ink">{jobs.length}</span> {jobs.length === 1 ? "role" : "roles"}
        </p>
        {hasResume ? (
          <div className="inline-flex border border-ink/20 text-[14px]" role="group" aria-label="Sort">
            <Link href={href({ sort: undefined })} aria-current={sortByFit ? "true" : undefined} className={`px-3.5 py-1.5 ${sortByFit ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>Best fit</Link>
            <Link href={href({ sort: "new" })} aria-current={!sortByFit ? "true" : undefined} className={`px-3.5 py-1.5 ${!sortByFit ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>Newest</Link>
          </div>
        ) : user ? (
            <p className="text-muted">
              <Link href="/me" className="underline decoration-1 underline-offset-4 hover:text-brand">Add your resume</Link> to see your fit for each role.
            </p>
          ) : (
            <p className="text-muted">
              <Link href="/signup?next=/jobs" className="underline decoration-1 underline-offset-4 hover:text-brand">Create your profile</Link> or{" "}
              <Link href="/signin?next=/jobs" className="text-ink underline decoration-1 underline-offset-4">sign in</Link> to see who&rsquo;s hiring and your fit for each role.
            </p>
          )}
      </div>

      {jobs.length ? (
        <>
          <JobLedger showScore={hasResume} marks={jobs.some((j) => !j.company.hidden)}>
            {jobs.map((j) => (
              <JobRow key={j.id} job={j} match={scores?.get(j.id)} marks={jobs.some((x) => !x.company.hidden)} />
            ))}
          </JobLedger>
        </>
      ) : (
        <Empty title="No roles match those filters" action={<Link href="/jobs" className="btn-ink">Clear filters</Link>}>
          Remove a filter above, try a broader location, or search by skill instead of title.
        </Empty>
      )}
    </div>
    </>
  );
}

function Tab({ href, active, count, children }: { href: string; active: boolean; count: number; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex shrink-0 items-center gap-2 border-b-2 pb-3.5 text-[15px] ${
        active ? "border-brand text-white" : "border-transparent text-white/60 hover:text-white"
      }`}
    >
      {children}
      <span className={`tabular-nums ${active ? "text-white/80" : "text-white/60"}`}>{count}</span>
    </Link>
  );
}
