import Link from "next/link";
import type { ReactNode } from "react";
import type { Company, Links } from "@/lib/db/schema";
import { imageUrl } from "@/lib/image-url";
import { PLATFORMS, linkText, type LinkKey } from "@/lib/links";
import { REDACTED } from "@/lib/privacy";
import { SEGMENT_LABEL } from "@/lib/format";

/**
 * The MAVERIX primary wordmark (from the official 2026 logo suite), inlined so
 * the letters follow currentColor and the R's leg stays MAVERIX red.
 */
export function Wordmark({ className = "", height = 16, compact = false }: { className?: string; height?: number; compact?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <svg viewBox="0 0 864 99.62" height={height} width={(height * 864) / 99.62} role="img" aria-label="MAVERIX">
        <g fill="currentColor">
          <polygon points="388.44 0 384.5 0 342.2 85.5 299.89 0 284.88 0 334.06 99.38 335.32 99.38 339.26 99.38 349.07 99.38 344.16 89.48 388.44 0" />
          <polygon points="262.86 99.38 213.68 0 212.41 0 208.47 0 198.67 0 203.57 9.91 159.29 99.38 163.23 99.38 205.54 13.89 247.85 99.38 262.86 99.38" />
          <rect x="709.38" y=".24" width="15.01" height="99.38" />
          <polygon points="864 99.62 824.67 45.71 857.84 .24 853.53 .24 822.52 42.75 791.5 .24 774.87 .24 814.2 54.15 781.03 99.62 785.35 99.62 816.36 57.11 847.37 99.62 864 99.62" />
          <path d="M579.69,0l2.66,3.72h28.47c11.13,0,20.89,6.05,24.23,15.78.77,2.45,1.2,5.05,1.22,7.75-.02,2.7-.45,5.3-1.22,7.75-2.84,8.29-10.36,13.89-19.4,15.37l2.95,4.13h1.25l4.78-.02c14.51-.49,26.17-12.44,26.17-27.06,0-.06,0-.11,0-.17,0-.06,0-.11,0-.17,0-14.63-11.66-26.58-26.17-27.06l-4.78-.02h-40.14Z" />
          <polygon points="599.62 50.78 567.87 50.78 567.69 99.56 582.41 99.56 582.59 54.51 602.28 54.51 599.62 50.78" />
          <polygon points="512.98 3.92 512.98 .12 434.56 .12 434.56 .12 434.56 99.5 434.56 99.5 512.98 99.5 512.98 95.71 449.04 95.71 449.04 51.71 498.48 51.71 498.48 47.91 449.04 47.91 449.04 3.92 512.98 3.92" />
          <polygon points="105.19 0 101.25 0 98.69 0 98.69 5.16 58.13 87.14 15.01 0 0 0 2.77 5.61 2.77 99.38 6.57 99.38 6.57 13.28 49.18 99.38 52.07 99.38 56.01 99.38 64.19 99.38 60.1 91.12 98.69 13.12 98.69 99.38 113.17 99.38 113.17 0 105.19 0" />
        </g>
        <polygon fill="#b72537" points="650.78 99.62 634.47 99.62 563.38 0 579.69 0 650.78 99.62" />
      </svg>
      <span className={`meta border-l border-current/30 pl-3 leading-none opacity-70 ${compact ? "max-sm:hidden" : ""}`}>Careers</span>
    </span>
  );
}

/** Segment marker: square, diamond or circle, so segments differ by shape, not color. */
export function SegmentMark({ segment, size = 8 }: { segment: string; size?: number }) {
  const shape = segment === "executive" ? "rotate-45 scale-[0.8]" : segment === "proptech" ? "rounded-full" : "";
  return <span aria-hidden className={`inline-block shrink-0 bg-current ${shape}`} style={{ width: size, height: size }} />;
}

export function SegmentTag({ segment }: { segment: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-[15px] text-current opacity-80">
      <span className="text-brand"><SegmentMark segment={segment} size={7} /></span>
      {SEGMENT_LABEL[segment]}
    </span>
  );
}

function initials(name: string) {
  return name
    .replace(/&/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

/** Company logo when one is uploaded, otherwise its initials in a square. */
export function CompanyMark({
  company,
  size = 44,
}: {
  company: Pick<Company, "name"> & Partial<Pick<Company, "id" | "logoVersion">> & { hidden?: boolean };
  size?: number;
}) {
  if (company.hidden)
    return (
      <span
        aria-hidden
        className="inline-flex shrink-0 items-center justify-center overflow-hidden border border-ink/10 bg-paper"
        style={{ width: size, height: size }}
      >
        <span className="blur-[3px] select-none" style={{ fontSize: size * 0.3 }}>{initials(company.name)}</span>
      </span>
    );
  const src = company.id ? imageUrl("company", company.id, company.logoVersion) : null;
  if (src)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" width={size} height={size} className="shrink-0 border border-ink/10 bg-surface object-contain" style={{ width: size, height: size }} />
    );
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center border border-ink/15 bg-surface tracking-[0.12em] text-ink"
      style={{ width: size, height: size, fontSize: size * 0.3 }}
    >
      {initials(company.name)}
    </span>
  );
}

const HIDDEN_HINT = "Sign in to see the company";

/**
 * A company's name, or for signed-out visitors a blurred stand-in. The stand-in
 * is generic text from the server, so nothing readable sits under the blur.
 */
export function CompanyName({ company, className = "" }: { company: { name: string; hidden?: boolean }; className?: string }) {
  if (!company.hidden) return <span className={className}>{company.name}</span>;
  return (
    <span className={`inline-block ${className}`} title={HIDDEN_HINT}>
      <span aria-hidden className="blur-[5px] select-none">{company.name}</span>
      <span className="sr-only">Company hidden. Sign in to see it.</span>
    </span>
  );
}

/** Text that may contain redacted mentions of a company, shown blurred in place. */
export function Redactable({ text }: { text: string }) {
  if (!text.includes(REDACTED)) return <>{text}</>;
  const parts = text.split(REDACTED);
  return (
    <>
      {parts.map((part, i) => (
        <span key={i}>
          {part}
          {i < parts.length - 1 && (
            <span title={HIDDEN_HINT}>
              <span aria-hidden className="blur-[4px] select-none">Company</span>
              <span className="sr-only">the company</span>
            </span>
          )}
        </span>
      ))}
    </>
  );
}

/** A person's photo, or their initials. Round, so people never read as companies. */
export function Avatar({
  person,
  size = 40,
  tone = "light",
}: {
  person: { id: string; name: string; photoVersion?: number | null };
  size?: number;
  tone?: "light" | "dark";
}) {
  const src = imageUrl("user", person.id, person.photoVersion);
  if (src)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
    );
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full ${tone === "dark" ? "bg-white/12 text-white" : "bg-oxblood text-white"}`}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials(person.name)}
    </span>
  );
}

/** Who's hiring: the person who posts the company's roles. */
export function HiringContact({
  person,
  bare = false,
}: {
  person: { id: string; name: string; title: string; links: Links; photoVersion: number | null };
  /** Leave out the rule and label, for a section that already has its own heading. */
  bare?: boolean;
}) {
  return (
    <div className={bare ? "" : "self-start border-t border-ink pt-5"}>
      {!bare && <p className="text-[15px] text-muted">Hiring contact</p>}
      <div className={`${bare ? "" : "mt-4 "}flex items-center gap-4`}>
        <Avatar person={person} size={56} />
        <div className="min-w-0">
          <p className="text-[17px]">{person.name}</p>
          {person.title && <p className="text-[15px] text-muted">{person.title}</p>}
        </div>
      </div>
      <div className="mt-4">
        <LinkList links={person.links} order={["linkedin", "x"]} />
      </div>
    </div>
  );
}

/** Profile links as plain text: the platform, then the handle or domain. */
export function LinkList({ links, order, tone = "light" }: { links: Links; order: readonly LinkKey[]; tone?: "light" | "dark" }) {
  const items = order.filter((k) => links[k]);
  if (!items.length) return null;
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[15px]">
      {items.map((k) => (
        <li key={k}>
          <a
            href={links[k]}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className={`group inline-flex items-baseline gap-2 ${tone === "dark" ? "text-white" : "text-ink"}`}
          >
            <span className={tone === "dark" ? "text-white/55" : "text-muted"}>{PLATFORMS[k].label}</span>
            <span className="underline decoration-current/30 underline-offset-4 group-hover:text-brand group-hover:decoration-brand">
              {linkText(k, links[k]!)}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Fit score: the number, and a thin red rule for comparing down a list. */
export function ScoreTape({ score, compact = false }: { score: number; compact?: boolean }) {
  const strong = score >= 70;
  return (
    <div className={compact ? "w-[96px]" : "w-full"} aria-label={`${score}% fit`}>
      <div className="flex items-baseline justify-between">
        <span
          className={`tabular-nums tracking-[-0.02em] ${compact ? "text-[22px]" : "text-[56px] leading-none"} ${strong ? "text-brand" : "text-ink"}`}
        >
          {score}
          <span className={compact ? "text-[13px]" : "text-[22px]"}>%</span>
        </span>
        {!compact && <span className="text-[15px] text-muted">fit</span>}
      </div>
      <div className={`mt-2 w-full bg-ink/12 ${compact ? "h-px" : "h-[2px]"}`}>
        <div className={`fill-in h-full ${strong ? "bg-brand" : "bg-ink/60"}`} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}

/**
 * One tick per core skill the role asks for, filled when the resume has it.
 * Shows why a score is what it is, without reading the reasons.
 */
export function SkillTicks({ have, of, tone = "light" }: { have: number; of: number; tone?: "light" | "dark" }) {
  if (!of) return null;
  const empty = tone === "dark" ? "bg-white/20" : "bg-ink/15";
  return (
    <span className="inline-flex items-center gap-2" aria-label={`${have} of ${of} core skills`}>
      <span aria-hidden className="flex gap-[3px]">
        {Array.from({ length: of }, (_, i) => (
          <span key={i} className={`h-2.5 w-[5px] ${i < have ? "bg-brand" : empty}`} />
        ))}
      </span>
      <span className={`text-[13px] tabular-nums ${tone === "dark" ? "text-white/60" : "text-muted"}`}>
        {have}/{of} skills
      </span>
    </span>
  );
}

/** Minimal formatter for job descriptions: "## " headings, "- " bullets, paragraphs. */
/** Job text with **bold** lead-ins, still blurring redacted company mentions. */
function Rich({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  if (parts.length === 1) return <Redactable text={text} />;
  return (
    <>
      {parts.map((part, i) => (i % 2 ? <strong key={i}><Redactable text={part} /></strong> : <Redactable key={i} text={part} />))}
    </>
  );
}

export function Description({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push(<p key={blocks.length}><Rich text={para.join(" ")} /></p>);
    if (list.length)
      blocks.push(
        <ul key={blocks.length}>
          {list.map((li, i) => (
            <li key={i}><Rich text={li} /></li>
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
      blocks.push(<h3 key={blocks.length}><Redactable text={line.slice(3)} /></h3>);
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
    <div className="bg-paper px-6 py-12 text-center">
      <p className="text-[20px]">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-md text-muted">{children}</div>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/** Black title band that continues the header, used at the top of app pages. */
export function PageBand({
  label,
  title,
  children,
  after,
}: {
  label?: string;
  title: string;
  children?: ReactNode;
  after?: ReactNode;
}) {
  return (
    <div className="bg-ink text-white">
      <div className="mx-auto max-w-[1240px] px-5 pt-12 pb-12 md:px-8">
        {label && <p className="mb-4 text-[15px] text-white/55">{label}</p>}
        <h1 className="display text-[clamp(2.3rem,4.6vw,3.6rem)]">{title}</h1>
        {children && <div className="mt-4 max-w-2xl text-[18px] leading-relaxed text-white/70">{children}</div>}
        {after}
      </div>
    </div>
  );
}

/**
 * One joined search control: what, where, go. Reads as a single field, so it is
 * obvious where to start. Extra hidden inputs carry the current filters.
 */
export function SearchBar({
  q,
  location,
  hidden,
  idPrefix = "s",
  size = "lg",
}: {
  q?: string;
  location?: string;
  hidden?: Record<string, string | undefined>;
  idPrefix?: string;
  size?: "lg" | "md";
}) {
  const h = size === "lg" ? "h-[60px]" : "h-[52px]";
  return (
    <form action="/jobs" role="search" className={`flex w-full flex-col bg-surface text-ink ring-brand focus-within:ring-2 sm:flex-row sm:items-stretch ${size === "lg" ? "sm:h-[60px]" : "sm:h-[52px]"}`}>
      {hidden && Object.entries(hidden).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <label htmlFor={`${idPrefix}-q`} className="sr-only">Title, skill or company</label>
      <input
        id={`${idPrefix}-q`}
        name="q"
        defaultValue={q}
        placeholder="Title, skill or company"
        className={`${h} min-w-0 bg-transparent sm:flex-1 px-5 text-[16px] placeholder:text-muted focus:outline-none sm:h-auto`}
      />
      <span aria-hidden className="mx-5 h-px bg-line sm:mx-0 sm:my-3 sm:h-auto sm:w-px" />
      <label htmlFor={`${idPrefix}-loc`} className="sr-only">City or state</label>
      <input
        id={`${idPrefix}-loc`}
        name="location"
        defaultValue={location}
        placeholder="City or state"
        className={`${h} min-w-0 bg-transparent px-5 text-[16px] placeholder:text-muted focus:outline-none sm:h-auto sm:w-52`}
      />
      <button className={`btn-tape ${h} sm:h-auto sm:px-8`}>Search</button>
    </form>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="link-rule">
      {children}
    </Link>
  );
}
