"use client";

import { saveCompany, saveJob, savePerson } from "@/app/actions";
import type { Company, Job, Links } from "@/lib/db/schema";
import { DEPARTMENTS, KIND_LABEL, SEGMENT_BLURB, SEGMENT_LABEL, SENIORITY_LABEL, WORKPLACE_LABEL } from "@/lib/format";
import { LINK_SETS } from "@/lib/links";
import { SKILLS } from "@/lib/match/taxonomy";
import { ActionForm, Submit } from "./forms";
import { LinkFields } from "./profile-bits";
import { SegmentMark } from "./ui";

export function CompanyForm({ company }: { company: Company | null }) {
  return (
    <ActionForm action={saveCompany} className="space-y-5">
      {(s) => {
        const v = (k: keyof Company) => s?.fields?.[k] ?? (company ? String(company[k] ?? "") : "");
        return (
          <>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="c-name" className="label">Company name</label>
                <input id="c-name" name="name" required defaultValue={v("name")} className="field" />
              </div>
              <div>
                <label htmlFor="c-kind" className="label">Type of company</label>
                <select id="c-kind" name="kind" defaultValue={v("kind") || "brokerage"} className="field">
                  {Object.entries(KIND_LABEL).map(([k, l]) => (
                    <option key={k} value={k}>{l}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="c-loc" className="label">Headquarters</label>
                <input id="c-loc" name="location" defaultValue={v("location")} placeholder="Denver, CO" className="field" />
              </div>
              <div>
                <label htmlFor="c-size" className="label">Size</label>
                <input id="c-size" name="size" defaultValue={v("size")} placeholder="400 agents, 9 offices" className="field" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="c-web" className="label">Website</label>
                <input id="c-web" name="website" type="url" defaultValue={v("website")} placeholder="https://" className="field" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="c-about" className="label">About</label>
                <textarea id="c-about" name="about" rows={5} defaultValue={v("about")} className="field" placeholder="What you do, where, and what makes you a good place to work." />
              </div>
            </div>
            <LinkFields order={LINK_SETS.company} links={company?.links ?? {}} fields={s?.fields} />
            <Submit pendingText="Saving…">{company ? "Save company" : "Save and post a job"}</Submit>
          </>
        );
      }}
    </ActionForm>
  );
}

/** The hiring contact's own details, shown to candidates on the company's roles. */
export function PersonForm({ person }: { person: { name: string; title: string; links: Links } }) {
  return (
    <ActionForm action={savePerson} className="space-y-5">
      {(s) => (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="p-name" className="label">Your name</label>
              <input id="p-name" name="name" required defaultValue={s?.fields?.name ?? person.name} autoComplete="name" className="field" />
            </div>
            <div>
              <label htmlFor="p-title" className="label">Your title</label>
              <input id="p-title" name="title" defaultValue={s?.fields?.title ?? person.title} placeholder="Head of Talent" autoComplete="organization-title" className="field" />
            </div>
          </div>
          <LinkFields order={LINK_SETS.person} links={person.links} fields={s?.fields} />
          <Submit pendingText="Saving…">Save your details</Submit>
        </>
      )}
    </ActionForm>
  );
}

const GROUPS = [...new Set(SKILLS.map((s) => s.group))];

export function JobForm({ job }: { job: Job | null }) {
  return (
    <ActionForm action={saveJob} className="space-y-8">
      {(s) => {
        const v = (k: keyof Job) => s?.fields?.[k] ?? (job && job[k] != null ? String(job[k]) : "");
        return (
          <>
            {job && <input type="hidden" name="id" value={job.id} />}
            <fieldset>
              <legend className="label">Who is this role for?</legend>
              <div className="grid gap-2 md:grid-cols-3">
                {(["brokerage", "executive", "proptech"] as const).map((seg) => (
                  <label key={seg} className="cursor-pointer border border-ink/20 bg-surface p-4 has-checked:border-ink has-checked:ring-1 has-checked:ring-ink has-focus-visible:outline-2 has-focus-visible:outline-brand">
                    <input type="radio" name="segment" value={seg} defaultChecked={(v("segment") || "brokerage") === seg} className="sr-only" />
                    <span className="flex items-center gap-2">
                      <SegmentMark segment={seg} /> {SEGMENT_LABEL[seg]}
                    </span>
                    <span className="mt-1 block text-sm leading-snug text-muted">{SEGMENT_BLURB[seg]}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="j-title" className="label">Job title</label>
                <input id="j-title" name="title" required defaultValue={v("title")} placeholder="Transaction Coordinator" className="field" />
              </div>
              <div>
                <label htmlFor="j-dept" className="label">Department</label>
                <select id="j-dept" name="department" defaultValue={v("department") || "Operations"} className="field">
                  {DEPARTMENTS.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="j-lvl" className="label">Level</label>
                <select id="j-lvl" name="seniority" defaultValue={v("seniority") || "mid"} className="field">
                  {Object.entries(SENIORITY_LABEL).map(([k, l]) => (
                    <option key={k} value={k}>{l}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="j-loc" className="label">Location</label>
                <input id="j-loc" name="location" required defaultValue={v("location")} placeholder="Austin, TX" className="field" />
                <p className="hint">City, state. Use &ldquo;Remote, US&rdquo; for remote roles.</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="j-wp" className="label">Workplace</label>
                  <select id="j-wp" name="workplace" defaultValue={v("workplace") || "onsite"} className="field">
                    {Object.entries(WORKPLACE_LABEL).map(([k, l]) => (
                      <option key={k} value={k}>{l}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="j-type" className="label">Type</label>
                  <select id="j-type" name="employmentType" defaultValue={v("employmentType") || "full-time"} className="field">
                    <option value="full-time">Full time</option>
                    <option value="part-time">Part time</option>
                    <option value="contract">Contract</option>
                  </select>
                </div>
              </div>
              <div className="sm:col-span-2">
                <span className="label">Annual base pay (USD)</span>
                <div className="flex items-center gap-3">
                  <label htmlFor="j-min" className="sr-only">Minimum</label>
                  <input id="j-min" name="salaryMin" inputMode="numeric" defaultValue={v("salaryMin")} placeholder="60000" className="field" />
                  <span className="text-muted">to</span>
                  <label htmlFor="j-max" className="sr-only">Maximum</label>
                  <input id="j-max" name="salaryMax" inputMode="numeric" defaultValue={v("salaryMax")} placeholder="75000" className="field" />
                </div>
                <p className="hint">Roles with pay listed get noticeably more applicants. Several states require it.</p>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="j-sum" className="label">One-line summary</label>
                <input id="j-sum" name="summary" required maxLength={200} defaultValue={v("summary")} placeholder="Take residential files from contract to close for a team of 30 agents." className="field" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="j-desc" className="label">Description</label>
                <textarea
                  id="j-desc"
                  name="description"
                  required
                  rows={14}
                  defaultValue={v("description")}
                  className="field font-[inherit] leading-relaxed"
                  placeholder={"What the job is, in a paragraph.\n\n## What you'll do\n- Manage 30 active files in SkySlope\n- …\n\n## What we're looking for\n- Two years of transaction coordination\n- …"}
                />
                <p className="hint">Start a line with &ldquo;## &rdquo; for a heading and &ldquo;- &rdquo; for a bullet. Name the tools and licenses you need; that&rsquo;s what we match on.</p>
              </div>
            </div>

            <details className="bg-paper p-5" open={!!job}>
              <summary className="cursor-pointer">Skills to match on</summary>
              <p className="mt-2 text-[15px] text-muted">
                {job
                  ? "These drive half of each candidate's score."
                  : "Leave these blank and we'll pick them from your description. You can adjust them after posting."}
              </p>
              <div className="mt-5 grid gap-6 md:grid-cols-2">
                {GROUPS.map((g) => (
                  <fieldset key={g}>
                    <legend className="mb-2 text-sm font-medium text-muted">{g}</legend>
                    <div className="flex flex-wrap gap-1.5">
                      {SKILLS.filter((sk) => sk.group === g).map((sk) => (
                        <label key={sk.label} className="cursor-pointer border border-ink/20 px-2.5 py-1 text-[14px] has-checked:border-ink has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-brand">
                          <input type="checkbox" name="skills" value={sk.label} defaultChecked={job?.skills.includes(sk.label)} className="sr-only" />
                          {sk.label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}
              </div>
            </details>

            <Submit pendingText={job ? "Saving…" : "Posting…"} className="btn-tape !px-6 !py-3">
              {job ? "Save changes" : "Post job"}
            </Submit>
          </>
        );
      }}
    </ActionForm>
  );
}
