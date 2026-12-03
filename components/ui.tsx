import Link from "next/link";
import type { ReactNode } from "react";
import type { Company } from "@/lib/db/schema";
import { SEGMENT_LABEL } from "@/lib/format";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-baseline gap-2 ${className}`}>
      <span className="wide text-[22px] font-black tracking-[-0.04em]">MAVERIX</span>
      <span className="text-[15px] font-medium text-muted">Jobs</span>
    </span>
  );
}

const SEG_COLOR: Record<string, string> = {
  brokerage: "bg-seg-brokerage",
  executive: "bg-seg-executive",
  proptech: "bg-seg-proptech",
};

/** Segment marker: square, diamond or circle, so it reads without relying on color. */
export function SegmentMark({ segment, size = 10 }: { segment: string; size?: number }) {
  const shape =
    segment === "executive" ? "rotate-45 scale-[0.82]" : segment === "proptech" ? "rounded-full" : "";
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 ${SEG_COLOR[segment] ?? "bg-ink"} ${shape}`}
      style={{ width: size, height: size }}
    />
  );
}

export function SegmentTag({ segment }: { segment: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm font-medium text-ink">
      <SegmentMark segment={segment} />
      {SEGMENT_LABEL[segment]}
    </span>
  );
}

export function CompanyMark({ company, size = 44 }: { company: Pick<Company, "name" | "kind">; size?: number }) {
  const initials = company.name
    .replace(/&/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
  return (
    <span
      aria-hidden
      className="wide inline-flex shrink-0 items-center justify-center rounded-[6px] border border-ink/15 bg-surface font-extrabold text-ink"
      style={{ width: size, height: size, fontSize: size * 0.34 }}
    >
      {initials}
    </span>
  );
}

/**
 * Match score as a length of flagging tape. The number is the headline; the
 * tape gives the eye something to compare down a list.
 */
export function ScoreTape({ score, compact = false }: { score: number; compact?: boolean }) {
  const strong = score >= 70;
  return (
    <div className={compact ? "w-[92px]" : "w-full"} aria-label={`${score}% match`}>
      <div className="flex items-baseline justify-between">
        <span
          className={`wide font-extrabold tabular-nums tracking-[-0.03em] ${compact ? "text-[22px]" : "text-[44px] leading-none"} ${strong ? "text-tape" : "text-ink"}`}
        >
          {score}
          <span className={compact ? "text-[13px]" : "text-[20px]"}>%</span>
        </span>
        {!compact && <span className="text-sm text-muted">match</span>}
      </div>
      <div className={`mt-1.5 w-full overflow-hidden bg-ink/10 ${compact ? "h-[5px]" : "h-[9px]"}`}>
        <div
          className={`tape-fill h-full ${strong ? "bg-tape" : "bg-ink/55"}`}
          style={{
            width: `${score}%`,
            backgroundImage: strong
              ? "repeating-linear-gradient(-55deg, transparent 0 6px, rgba(255,255,255,.22) 6px 9px)"
              : undefined,
          }}
        />
      </div>
    </div>
  );
}

/** Minimal formatter for job descriptions: "## " headings, "- " bullets, paragraphs. */
export function Description({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push(<p key={blocks.length}>{para.join(" ")}</p>);
    if (list.length)
      blocks.push(
        <ul key={blocks.length}>
          {list.map((li, i) => (
            <li key={i}>{li}</li>
          ))}
        </ul>,
      );
    para = [];
    list = [];
  };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) {
      flush();
    } else if (line.startsWith("## ")) {
      flush();
      blocks.push(<h2 key={blocks.length}>{line.slice(3)}</h2>);
    } else if (/^[-*•]\s+/.test(line)) {
      if (para.length) flush();
      list.push(line.replace(/^[-*•]\s+/, ""));
    } else {
      if (list.length) flush();
      para.push(line);
    }
  }
  flush();
  return <div className="prose-job">{blocks}</div>;
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-ink/25 px-6 py-12 text-center">
      <p className="text-lg font-bold">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-muted">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border-b border-ink/15 pb-8">
      <h1 className="display text-[clamp(2.2rem,5vw,3.6rem)]">{title}</h1>
      {children && <div className="mt-4 max-w-2xl text-lg text-muted">{children}</div>}
    </div>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="font-semibold underline decoration-ink/30 underline-offset-4 hover:decoration-tape">
      {children}
    </Link>
  );
}
