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
        <p role="alert" className="mt-4 rounded-md border border-tape/40 bg-tape/8 px-3 py-2.5 text-[15px] font-medium text-tape-deep">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p role="status" className="mt-4 text-[15px] font-medium text-seg-brokerage">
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
