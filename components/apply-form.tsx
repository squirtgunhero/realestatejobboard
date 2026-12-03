"use client";

import { applyToJob } from "@/app/actions";
import { ActionForm, Submit } from "./forms";

export function ApplyForm({ jobId, slug, company }: { jobId: string; slug: string; company: string }) {
  return (
    <ActionForm action={applyToJob}>
      {(state) =>
        state?.ok ? (
          <p className="rounded-md bg-seg-brokerage px-4 py-3 font-semibold text-white">
            Applied. {company} can now see your resume and match score.
          </p>
        ) : (
          <>
            <input type="hidden" name="jobId" value={jobId} />
            <input type="hidden" name="slug" value={slug} />
            <label htmlFor="note" className="label">
              Note to the hiring team <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea id="note" name="note" rows={4} maxLength={2000} className="field" placeholder="Anything your resume doesn't say" />
            <Submit className="btn-tape mt-3 w-full" pendingText="Applying…">
              Apply with your resume
            </Submit>
          </>
        )
      }
    </ActionForm>
  );
}
