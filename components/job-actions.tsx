"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toggleSavedJob } from "@/app/actions";

const iconBtn =
  "inline-flex h-11 w-11 items-center justify-center border border-ink/25 text-ink transition-colors hover:border-ink disabled:opacity-50";

/** Bookmark a role. Signed-out visitors are sent to sign in and brought back. */
export function SaveButton({ jobId, slug, saved: initial }: { jobId: string; slug: string; saved: boolean }) {
  const [saved, setSaved] = useState(initial);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      className={iconBtn}
      aria-pressed={saved}
      aria-label={saved ? "Saved. Remove from saved roles" : "Save this role"}
      title={saved ? "Saved" : "Save"}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await toggleSavedJob(jobId, slug);
          if ("signIn" in r) router.push(r.signIn);
          else setSaved(r.saved);
        })
      }
    >
      <svg aria-hidden width="14" height="18" viewBox="0 0 14 18">
        <path
          d="M1 1h12v16l-6-4.5L1 17z"
          fill={saved ? "var(--color-brand)" : "none"}
          stroke={saved ? "var(--color-brand)" : "currentColor"}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

/** Opens the device's share sheet where there is one, otherwise copies the link. */
export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        className={iconBtn}
        aria-label="Share this role"
        title="Share"
        onClick={async () => {
          const url = window.location.href;
          if (navigator.share) {
            try {
              await navigator.share({ title, url });
            } catch {
              /* closed the share sheet */
            }
            return;
          }
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
      >
        <svg aria-hidden width="16" height="18" viewBox="0 0 16 18" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M8 12V1M4 5l4-4 4 4M1 10v7h14v-7" strokeLinejoin="round" />
        </svg>
      </button>
      <span role="status" className={`settle absolute top-full left-1/2 mt-2 -translate-x-1/2 bg-ink px-2.5 py-1 text-[13px] whitespace-nowrap text-white ${copied ? "" : "hidden"}`}>
        Link copied
      </span>
    </span>
  );
}

/** A row of cards that scrolls sideways, with previous and next buttons for mouse users. */
export function CardRail({ children, label }: { children: ReactNode; label: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const move = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <div>
      <div className="mb-4 hidden justify-end gap-2 sm:flex">
        <button type="button" onClick={() => move(-1)} className={iconBtn} aria-label={`Scroll ${label} back`}>
          <svg aria-hidden width="14" height="12" viewBox="0 0 14 12" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M6 1L1 6l5 5M1 6h13" /></svg>
        </button>
        <button type="button" onClick={() => move(1)} className={iconBtn} aria-label={`Scroll ${label} forward`}>
          <svg aria-hidden width="14" height="12" viewBox="0 0 14 12" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M8 1l5 5-5 5M13 6H0" /></svg>
        </button>
      </div>
      <ul
        ref={ref}
        aria-label={label}
        className="relative -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-2 md:mx-0 md:scroll-px-0 md:px-0 [scrollbar-width:thin]"
      >
        {children}
      </ul>
    </div>
  );
}
