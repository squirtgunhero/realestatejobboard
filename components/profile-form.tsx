"use client";

import { useState } from "react";
import { saveProfile } from "@/app/actions";
import { SEGMENT_LABEL, SENIORITY_LABEL } from "@/lib/format";
import { ActionForm, Submit } from "./forms";
import { SegmentMark } from "./ui";

type P = {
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
  return (
    <ActionForm action={saveProfile}>
      {() => (
        <>
          <PreserveFields />
          <label
            htmlFor="resume"
            className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-ink/25 bg-paper/60 px-5 py-8 text-center hover:border-ink has-focus-visible:outline-2 has-focus-visible:outline-tape"
          >
            <span className="font-bold">{name ?? (hasResume ? "Replace your resume" : "Choose your resume")}</span>
            <span className="mt-1 text-sm text-muted">PDF, Word (.docx) or text, up to 5 MB</span>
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
    <ActionForm action={saveProfile} className="space-y-6">
      {() => (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="headline" className="label">Headline</label>
              <input id="headline" name="headline" defaultValue={p.headline} maxLength={140} className="field" placeholder="Transaction coordinator, 400+ files a year" />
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
          </div>

          <fieldset>
            <legend className="label">Roles you want</legend>
            <div className="flex flex-wrap gap-2">
              {(["brokerage", "executive", "proptech"] as const).map((s) => (
                <label key={s} className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-ink/20 bg-surface px-4 py-2 has-checked:border-ink has-focus-visible:outline-2 has-focus-visible:outline-tape">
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
                <span className="font-semibold">Open to remote roles</span>
              </span>
            </label>
            <label className="flex items-start gap-3">
              <input type="checkbox" name="visibleToEmployers" defaultChecked={p.visibleToEmployers} className="mt-1 size-4 accent-ink" />
              <span>
                <span className="font-semibold">Let employers find me</span>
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
