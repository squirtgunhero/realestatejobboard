"use client";

import { useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { saveImage } from "@/app/actions";
import type { Links } from "@/lib/db/schema";
import { PLATFORMS, type LinkKey } from "@/lib/links";
import { ActionForm } from "./forms";

/**
 * Photo or logo picker. Choosing a file shows it straight away and uploads it,
 * so there is no separate save step.
 */
export function ImagePicker({
  target,
  current,
  fallback,
  shape = "round",
  size = 96,
}: {
  target: "user" | "company";
  current: string | null;
  fallback: ReactNode;
  shape?: "round" | "square";
  size?: number;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const [removed, setRemoved] = useState(false);
  const noun = target === "company" ? "logo" : "photo";
  const src = removed ? null : (preview ?? current);

  return (
    <ActionForm action={saveImage}>
      {() => (
        <div className="flex items-center gap-5">
          <input type="hidden" name="target" value={target} />
          <div
            className={`relative shrink-0 overflow-hidden ${shape === "round" ? "rounded-full" : "border border-ink/10 bg-surface"}`}
            style={{ width: size, height: size }}
          >
            {src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt={`Your ${noun}`} className={`size-full ${shape === "round" ? "object-cover" : "object-contain"}`} />
            ) : (
              <div className="flex size-full items-center justify-center">{fallback}</div>
            )}
            <Pending shape={shape} />
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <label className="btn-line cursor-pointer !px-4 !py-2.5 has-focus-visible:outline-2 has-focus-visible:outline-brand">
                {src ? `Change ${noun}` : `Add a ${noun}`}
                <input
                  type="file"
                  name="image"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setPreview(URL.createObjectURL(f));
                    setRemoved(false);
                    e.target.form?.requestSubmit();
                  }}
                />
              </label>
              {src && (
                <button
                  name="remove"
                  value="1"
                  className="text-[14px] text-muted underline underline-offset-4 hover:text-ink"
                  onClick={() => {
                    setRemoved(true);
                    setPreview(null);
                  }}
                >
                  Remove
                </button>
              )}
            </div>
            <p className="hint !mt-0">PNG, JPG or WebP, up to 2 MB.{shape === "round" ? " A square photo works best." : ""}</p>
          </div>
        </div>
      )}
    </ActionForm>
  );
}

function Pending({ shape }: { shape: "round" | "square" }) {
  const { pending } = useFormStatus();
  if (!pending) return null;
  return (
    <span className={`absolute inset-0 flex items-center justify-center bg-ink/55 text-[12px] text-white ${shape === "round" ? "rounded-full" : ""}`}>
      Saving…
    </span>
  );
}

/** One field per platform. People can type a handle or paste a link; the server tidies it. */
export function LinkFields({ order, links, fields }: { order: readonly LinkKey[]; links: Links; fields?: Record<string, string> }) {
  return (
    <fieldset>
      <legend className="label">Links</legend>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {order.map((k) => (
          <div key={k} className="flex items-stretch border border-ink/25 bg-surface focus-within:border-ink">
            <label htmlFor={`link-${k}`} className="flex w-28 shrink-0 items-center border-r border-ink/10 px-3.5 text-[14px] text-muted">
              {PLATFORMS[k].label}
            </label>
            <input
              id={`link-${k}`}
              name={`link_${k}`}
              defaultValue={fields?.[`link_${k}`] ?? links[k] ?? ""}
              placeholder={PLATFORMS[k].placeholder}
              autoComplete="url"
              className="min-w-0 flex-1 bg-transparent px-3.5 py-3 text-[15px] placeholder:text-muted/70 focus:outline-none"
            />
          </div>
        ))}
      </div>
      <p className="hint">Paste a link or type a handle, like @yourname.</p>
    </fieldset>
  );
}
