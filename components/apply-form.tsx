"use client";

import { applyToJob } from "@/app/actions";
import { ActionForm, Submit } from "./forms";

export function ApplyForm({ jobId, slug, company }: { jobId: string; slug: string; company: string }) {
  return (
    <ActionForm action={applyToJob}>
      {(state) =>
        state?.ok ? (
          <p className="bg-ink px-4 py-3.5 text-white">
            Applied. {company} can now see your resume and match score.
          </p>
        ) : (
          <>
            <input type="hidden" name="jobId" value={jobId} />
            <input type="hidden" name="slug" value={slug} />
            <p className="text-[15px] text-ink/80">
              {company} will see your resume, your profile and how well you fit this role.
            </p>
            <details className="group mt-4">
              <summary className="cursor-pointer list-none py-1 text-[15px] underline underline-offset-4 group-open:hidden [&::-webkit-details-marker]:hidden">
                Add a message
              </summary>
              <label htmlFor="note" className="label">
                Message to {company} <span className="text-muted">(optional)</span>
              </label>
              <textarea
                id="note"
                name="note"
                rows={4}
                maxLength={2000}
                className="field"
                aria-describedby="note-hint"
              />
              <p id="note-hint" className="hint">
                Sent with your application. For example, when you could start or why this role interests you.
              </p>
            </details>
            <Submit className="btn-tape mt-4 w-full" pendingText="Applying…">
              Apply with your resume
            </Submit>
          </>
        )
      }
    </ActionForm>
  );
}
