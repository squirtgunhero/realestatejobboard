"use client";

import Link from "next/link";
import { useActionState } from "react";
import { quickMatch, type QuickMatch } from "@/app/actions";
import { ScoreTape } from "./ui";

const SAMPLE = `Office Manager, Coastal Living Realty — 2018 to Present
Run a 60-agent office: agent onboarding, MLS access, Follow Up Boss setup.
Process commission disbursements with accounting in QuickBooks.
Licensed real estate salesperson.`;

export function QuickMatch() {
  const [state, action, pending] = useActionState<QuickMatch | undefined, FormData>(quickMatch, undefined);

  return (
    <div className="rounded-xl border border-ink/15 bg-surface p-5 shadow-[0_1px_0_rgba(23,33,43,.06),0_18px_40px_-28px_rgba(23,33,43,.45)] md:p-6">
      <form action={action}>
        <label htmlFor="qm-text" className="text-[17px] font-bold">
          See where you fit
        </label>
        <p className="mt-1 text-[15px] text-muted">
          Paste a few lines from your resume. Nothing is saved.
        </p>
        <textarea
          id="qm-text"
          name="text"
          rows={6}
          required
          placeholder="Your most recent role, what you did there, and the tools you used"
          className="field mt-3 resize-y text-[14.5px] leading-relaxed"
        />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button className="btn-tape" disabled={pending}>
            {pending ? "Matching…" : "Match me"}
          </button>
          <button
            type="button"
            className="text-sm font-medium text-muted underline decoration-ink/25 underline-offset-4 hover:text-ink"
            onClick={(e) => {
              const ta = (e.currentTarget.form as HTMLFormElement).elements.namedItem("text") as HTMLTextAreaElement;
              ta.value = SAMPLE;
              ta.focus();
            }}
          >
            Use a sample
          </button>
        </div>
        {state?.error && <p className="mt-3 text-sm font-medium text-tape-deep" role="alert">{state.error}</p>}
      </form>

      {state?.results && (
        <div className="mt-6 border-t border-ink/12 pt-4" aria-live="polite">
          <p className="text-sm text-muted">
            {state.skills?.length
              ? `We picked up ${state.skills.length} skills. Your closest roles right now:`
              : "We didn't recognize many skills, so these are rough. Your closest roles:"}
          </p>
          <ol className="mt-3 space-y-4">
            {state.results.map((r) => (
              <li key={r.slug} className="grid grid-cols-[1fr_92px] items-center gap-4">
                <div className="min-w-0">
                  <Link href={`/jobs/${r.slug}`} className="font-bold hover:underline hover:decoration-tape hover:underline-offset-4">
                    {r.title}
                  </Link>
                  <p className="truncate text-sm text-muted">{r.company}, {r.location}</p>
                </div>
                <ScoreTape score={r.score} compact />
              </li>
            ))}
          </ol>
          <Link href="/signup" className="btn-ink mt-5 w-full">
            Upload your full resume
          </Link>
        </div>
      )}
    </div>
  );
}
