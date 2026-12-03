"use client";

import Link from "next/link";
import { useActionState } from "react";
import { quickMatch, type QuickMatch } from "@/app/actions";
import { CompanyName, Redactable, SkillTicks } from "./ui";

const SAMPLE = `Office Manager, Coastal Living Realty — 2018 to Present
Run a 60-agent office: agent onboarding, MLS access, Follow Up Boss setup.
Process commission disbursements with accounting in QuickBooks.
Licensed real estate salesperson.`;

/** Lives on the black hero: an oxblood panel, white type, one red action. */
export function QuickMatch() {
  const [state, action, pending] = useActionState<QuickMatch | undefined, FormData>(quickMatch, undefined);

  return (
    <div className="bg-oxblood p-6 text-white md:p-8">
      <form action={action}>
        <label htmlFor="qm-text" className="block text-[24px] leading-tight">
          See where you fit
        </label>
        <p className="mt-2 text-[15px] text-white/65">Paste a few lines from your resume to see your three closest roles. Nothing is saved.</p>
        <textarea
          id="qm-text"
          name="text"
          rows={6}
          required
          placeholder="Your most recent role, what you did there, and the tools you used"
          className="mt-5 w-full resize-y border border-white/20 bg-black/25 px-3.5 py-3 text-[14.5px] leading-relaxed text-white placeholder:text-white/40 focus:border-white focus:outline-none"
        />
        <div className="mt-4 flex flex-wrap items-center gap-5">
          <button className="btn-tape" disabled={pending}>
            {pending ? "Matching…" : "Match me"}
          </button>
          <button
            type="button"
            className="link-rule text-[11px] text-white/70"
            onClick={(e) => {
              const ta = (e.currentTarget.form as HTMLFormElement).elements.namedItem("text") as HTMLTextAreaElement;
              ta.value = SAMPLE;
              ta.focus();
            }}
          >
            Use a sample
          </button>
        </div>
        {state?.error && <p className="mt-4 text-[15px] text-[#ff9aa4]" role="alert">{state.error}</p>}
      </form>

      {state?.results && (
        <div className="mt-7 border-t border-white/15 pt-5" aria-live="polite">
          <p className="text-[14px] text-white/65">
            {state.skills?.length
              ? `We picked up ${state.skills.length} skills. Your closest roles right now:`
              : "We didn't recognize many skills, so these are rough. Your closest roles:"}
          </p>
          <ol className="mt-4 space-y-4">
            {state.results.map((r) => (
              <li key={r.slug} className="grid grid-cols-[1fr_auto] items-start gap-x-5 gap-y-3 border-t border-white/10 pt-4 first:border-t-0 first:pt-0">
                <div className="min-w-0">
                  <Link href={`/jobs/${r.slug}`} className="text-[16px] hover:text-brand">
                    <Redactable text={r.title} />
                  </Link>
                  <p className="truncate text-[13.5px] text-white/55">
                    <CompanyName company={{ name: r.company, hidden: r.companyHidden }} />, {r.location}
                  </p>
                </div>
                <p aria-label={`${r.score}% fit`} className="text-right text-[24px] leading-none tabular-nums">
                  {r.score}
                  <span className="text-[13px]">%</span>
                </p>
                <div className="col-span-2 -mt-2">
                  <SkillTicks have={r.have} of={r.of} tone="dark" />
                </div>
              </li>
            ))}
          </ol>
          <Link href="/signup" className="btn-tape mt-7 w-full">
            Create your profile
          </Link>
        </div>
      )}
    </div>
  );
}
