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
        <p role="alert" className="mt-4 border-l-2 border-brand bg-brand-soft px-4 py-3 text-[15px] text-brand-deep">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="mt-4 border-l-2 border-ink pl-4 text-[15px] text-ink">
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
