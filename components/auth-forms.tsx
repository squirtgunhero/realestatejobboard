"use client";

import Link from "next/link";
import { useState } from "react";
import { changePassword, signIn, signUp } from "@/app/actions";
import { ActionForm, Submit } from "./forms";

export function SignInForm({ next }: { next?: string }) {
  return (
    <ActionForm action={signIn} className="space-y-5">
      {(s) => (
        <>
          <input type="hidden" name="next" value={next ?? ""} />
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" name="email" type="email" autoComplete="email" required defaultValue={s?.fields?.email} className="field" />
          </div>
          <div>
            <label htmlFor="password" className="label">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" required className="field" />
          </div>
          <Submit pendingText="Signing in…" className="btn-ink w-full">Sign in</Submit>
          <p className="text-center text-[15px] text-muted">
            New here? <Link href={`/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-medium text-ink underline underline-offset-4">Create an account</Link>
          </p>
        </>
      )}
    </ActionForm>
  );
}

export function SignUpForm({ role: initialRole, next }: { role: "candidate" | "employer"; next?: string }) {
  const [role, setRole] = useState(initialRole);
  return (
    <ActionForm action={signUp} className="space-y-5">
      {(s) => (
        <>
          <input type="hidden" name="next" value={next ?? ""} />
          <fieldset>
            <legend className="label">I&rsquo;m here to</legend>
            <div className="grid grid-cols-2 gap-2">
              {([
                ["candidate", "Find a job", "Upload a resume, see matches"],
                ["employer", "Hire", "Post roles, review applicants"],
              ] as const).map(([value, title, sub]) => (
                <label
                  key={value}
                  className={`cursor-pointer border px-4 py-3 has-focus-visible:outline-2 has-focus-visible:outline-brand ${
                    role === value ? "border-ink bg-ink text-paper" : "border-ink/20 bg-surface hover:border-ink"
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={value}
                    checked={role === value}
                    onChange={() => setRole(value)}
                    className="sr-only"
                  />
                  <span className="block">{title}</span>
                  <span className={`block text-sm ${role === value ? "text-paper/70" : "text-muted"}`}>{sub}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="name" className="label">Your name</label>
            <input id="name" name="name" autoComplete="name" required defaultValue={s?.fields?.name} className="field" />
          </div>
          <div>
            <label htmlFor="email" className="label">{role === "employer" ? "Work email" : "Email"}</label>
            <input id="email" name="email" type="email" autoComplete="email" required defaultValue={s?.fields?.email} className="field" />
          </div>
          <div>
            <label htmlFor="password" className="label">Password</label>
            <input id="password" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={128} required className="field" />
            <p className="hint">At least 10 characters. A short phrase of a few words works well.</p>
          </div>
          <Submit pendingText="Creating account…" className="btn-ink w-full">Create account</Submit>
          <p className="text-center text-[15px] text-muted">
            Have an account? <Link href={`/signin${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-medium text-ink underline underline-offset-4">Sign in</Link>
          </p>
        </>
      )}
    </ActionForm>
  );
}

export function ChangePasswordForm() {
  return (
    <ActionForm action={changePassword} className="max-w-md space-y-5">
      {() => (
        <>
          <div>
            <label htmlFor="pw-current" className="label">Current password</label>
            <input id="pw-current" name="current" type="password" autoComplete="current-password" required className="field" />
          </div>
          <div>
            <label htmlFor="pw-new" className="label">New password</label>
            <input id="pw-new" name="password" type="password" autoComplete="new-password" required minLength={10} maxLength={128} className="field" />
            <p className="hint">At least 10 characters. Changing it signs you out on your other devices.</p>
          </div>
          <Submit pendingText="Saving…">Change password</Submit>
        </>
      )}
    </ActionForm>
  );
}
