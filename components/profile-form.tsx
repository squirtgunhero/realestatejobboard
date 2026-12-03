"use client";

import { useState } from "react";
import { saveProfile } from "@/app/actions";
import type { Links } from "@/lib/db/schema";
import { SEGMENT_LABEL, SENIORITY_LABEL } from "@/lib/format";
import { LINK_SETS } from "@/lib/links";
import { ActionForm, Submit } from "./forms";
import { LinkFields } from "./profile-bits";
import { SegmentMark } from "./ui";

type P = {
  name: string;
  about: string;
  links: Links;
  headline: string;
  location: string;
  segments: string[];
  openToRemote: boolean;
  visibleToEmployers: boolean;
  seniority: string | null;
  hasResume: boolean;
};

export function ResumeUpload({ hasResume }: { hasResume: boolean }) {
  const [name, setName] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  return (
    <ActionForm action={saveProfile}>
      {() => (
        <>
          <PreserveFields />
          <label
            htmlFor="resume"
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(false);
              const input = e.currentTarget.querySelector("input") as HTMLInputElement;
              if (e.dataTransfer.files.length) {
                input.files = e.dataTransfer.files;
                setName(e.dataTransfer.files[0].name);
              }
            }}
            className={`flex cursor-pointer flex-col items-center justify-center border border-dashed px-5 py-9 text-center transition-colors has-focus-visible:outline-2 has-focus-visible:outline-brand ${
              over ? "border-brand bg-brand-soft" : name ? "border-ink bg-surface" : "border-ink/30 bg-paper hover:border-ink"
            }`}
          >
            <svg aria-hidden width="22" height="26" viewBox="0 0 22 26" className={`mb-3 ${name ? "text-brand" : "text-ink/50"}`}>
              <path d="M1 1h13l7 7v17H1z M14 1v7h7" fill="none" stroke="currentColor" strokeWidth="1.3" />
            </svg>
            <span className="text-[16px]">{name ?? (hasResume ? "Drop a new resume here, or choose a file" : "Drop your resume here, or choose a file")}</span>
            <span className="mt-1 text-sm text-muted">{name ? "Ready to upload" : "PDF, Word (.docx) or text, up to 5 MB"}</span>
            <input
              id="resume"
              name="resume"
              type="file"
              accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              required
              className="sr-only"
              onChange={(e) => setName(e.target.files?.[0]?.name ?? null)}
            />
          </label>
          <Submit pendingText="Reading your resume…" className="btn-tape mt-3 w-full">
            {hasResume ? "Upload and rescore" : "Upload and see matches"}
          </Submit>
        </>
      )}
    </ActionForm>
  );
}

/** The upload form posts on its own; keep the saved preferences as they are. */
function PreserveFields() {
  return <input type="hidden" name="__upload" value="1" />;
}

export function ProfileForm({ p }: { p: P }) {
  return (
    <ActionForm action={saveProfile} className="space-y-7">
      {(s) => (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className="label">Your name</label>
              <input id="name" name="name" required defaultValue={s?.fields?.name ?? p.name} maxLength={80} autoComplete="name" className="field" />
            </div>
            <div>
              <label htmlFor="headline" className="label">Headline</label>
              <input id="headline" name="headline" defaultValue={s?.fields?.headline ?? p.headline} maxLength={140} className="field" placeholder="Transaction coordinator, 400+ files a year" />
              <p className="hint">Employers see this first, next to your name.</p>
            </div>
            <div>
              <label htmlFor="location" className="label">Where you&rsquo;re based</label>
              <input id="location" name="location" defaultValue={p.location} className="field" placeholder="Austin, TX" />
              <p className="hint">City, state. Used to score on-site and hybrid roles.</p>
            </div>
            <div>
              <label htmlFor="seniority" className="label">Your level</label>
              <select id="seniority" name="seniority" defaultValue={p.seniority ?? ""} className="field">
                <option value="">Read it from my resume</option>
                {Object.entries(SENIORITY_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
              <p className="hint">Change this if we read it wrong.</p>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="about" className="label">About you</label>
              <textarea
                id="about"
                name="about"
                rows={4}
                maxLength={2000}
                defaultValue={s?.fields?.about ?? p.about}
                className="field"
                placeholder="What you're great at, what you want next, and anything your resume doesn't show."
              />
            </div>
          </div>

          <LinkFields order={LINK_SETS.candidate} links={p.links} fields={s?.fields} />

          <fieldset>
            <legend className="label">Roles you want</legend>
            <div className="flex flex-wrap gap-2">
              {(["brokerage", "executive", "proptech"] as const).map((s) => (
                <label key={s} className="inline-flex cursor-pointer items-center gap-2 border border-ink/20 bg-surface px-4 py-2 has-checked:border-ink has-focus-visible:outline-2 has-focus-visible:outline-brand">
                  <input type="checkbox" name="segments" value={s} defaultChecked={p.segments.includes(s)} className="accent-ink" />
                  <SegmentMark segment={s} size={9} />
                  <span className="text-[15px] font-medium">{SEGMENT_LABEL[s]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="space-y-3">
            <label className="flex items-start gap-3">
              <input type="checkbox" name="openToRemote" defaultChecked={p.openToRemote} className="mt-1 size-4 accent-ink" />
              <span>
                <span className="font-medium">Open to remote roles</span>
              </span>
            </label>
            <label className="flex items-start gap-3">
              <input type="checkbox" name="visibleToEmployers" defaultChecked={p.visibleToEmployers} className="mt-1 size-4 accent-ink" />
              <span>
                <span className="font-medium">Let employers find me</span>
                <span className="block text-[15px] text-muted">
                  Hiring teams with a role that fits you can see your headline, skills and resume, even if you haven&rsquo;t applied.
                </span>
              </span>
            </label>
          </div>

          <Submit pendingText="Saving…">Save profile</Submit>
        </>
      )}
    </ActionForm>
  );
}
