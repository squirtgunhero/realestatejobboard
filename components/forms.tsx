"use client";

import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { FormState } from "@/app/actions";

type Action = (state: FormState, fd: FormData) => Promise<FormState>;

/** Wraps a server action with pending, error and success feedback. */
export function ActionForm({
  action,
  children,
  className,
  encType,
}: {
  action: Action;
  children: (state: FormState) => ReactNode;
  className?: string;
  encType?: string;
}) {
  const [state, formAction] = useActionState<FormState, FormData>(action, undefined);
  return (
    <form action={formAction} className={className} encType={encType}>
      {children(state)}
      {state?.error && (
        <p role="alert" className="settle mt-4 border-l-2 border-brand bg-brand-soft px-4 py-3 text-[15px] text-brand-deep">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="settle mt-4 flex items-center gap-3 bg-ink px-4 py-3 text-[15px] text-white">
          <svg aria-hidden width="14" height="11" viewBox="0 0 14 11" className="shrink-0 text-brand"><path d="M1 5.5l4 4L13 1" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
          {state.ok}
        </p>
      )}
    </form>
  );
}

export function Submit({ children, pendingText, className = "btn-ink" }: { children: ReactNode; pendingText: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending}>
      {pending ? pendingText : children}
    </button>
  );
}
