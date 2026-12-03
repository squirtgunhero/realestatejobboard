"use client";

import { setApplicationStatus } from "@/app/actions";

const OPTIONS: [string, string][] = [
  ["new", "New"],
  ["reviewing", "Reviewing"],
  ["interview", "Interviewing"],
  ["offer", "Offer"],
  ["declined", "Not moving forward"],
];

export function StatusSelect({ id, status }: { id: string; status: string }) {
  return (
    <form action={setApplicationStatus}>
      <input type="hidden" name="id" value={id} />
      <label className="sr-only" htmlFor={`st-${id}`}>Application status</label>
      <select
        id={`st-${id}`}
        name="status"
        defaultValue={status}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="field !py-1.5 text-sm"
      >
        {OPTIONS.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </form>
  );
}
