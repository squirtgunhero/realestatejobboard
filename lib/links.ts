/**
 * Profile links: which platforms each kind of profile offers, and how to turn
 * what people type ("@riley", "github.com/riley", a full URL) into a clean URL.
 */

export type LinkKey = "website" | "linkedin" | "github" | "x" | "instagram" | "facebook" | "youtube";

type Platform = {
  label: string;
  /** Hosts a URL for this platform may use. Empty means any host (a personal or company site). */
  hosts: string[];
  /** Builds a URL from a bare handle like "riley" or "@riley". */
  fromHandle?: (handle: string) => string;
  placeholder: string;
};

export const PLATFORMS: Record<LinkKey, Platform> = {
  website: { label: "Website", hosts: [], placeholder: "yoursite.com" },
  linkedin: {
    label: "LinkedIn",
    hosts: ["linkedin.com"],
    fromHandle: (h) => `https://www.linkedin.com/in/${h}`,
    placeholder: "linkedin.com/in/yourname",
  },
  github: { label: "GitHub", hosts: ["github.com"], fromHandle: (h) => `https://github.com/${h}`, placeholder: "github.com/yourname" },
  x: { label: "X", hosts: ["x.com", "twitter.com"], fromHandle: (h) => `https://x.com/${h}`, placeholder: "@yourhandle" },
  instagram: {
    label: "Instagram",
    hosts: ["instagram.com"],
    fromHandle: (h) => `https://www.instagram.com/${h}`,
    placeholder: "@yourhandle",
  },
  facebook: { label: "Facebook", hosts: ["facebook.com", "fb.com"], fromHandle: (h) => `https://www.facebook.com/${h}`, placeholder: "facebook.com/yourpage" },
  youtube: { label: "YouTube", hosts: ["youtube.com", "youtu.be"], fromHandle: (h) => `https://www.youtube.com/@${h}`, placeholder: "youtube.com/@yourchannel" },
};

/** The links each kind of profile asks for, in display order. */
export const LINK_SETS = {
  candidate: ["linkedin", "github", "x", "website"],
  person: ["linkedin", "x"],
  company: ["linkedin", "instagram", "x", "facebook", "youtube", "github"],
} as const satisfies Record<string, readonly LinkKey[]>;

const HANDLE = /^@?([A-Za-z0-9._-]{1,60})$/;

/** Returns a normalized https URL, "" for empty input, or an error people can act on. */
export function normalizeLink(key: LinkKey, raw: string): { url: string } | { error: string } {
  const p = PLATFORMS[key];
  const value = raw.trim();
  if (!value) return { url: "" };

  const handle = value.match(HANDLE);
  if (handle && p.fromHandle && !value.includes(".")) return { url: p.fromHandle(handle[1]) };

  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return { error: `${p.label}: that doesn't look like a link. Try ${p.placeholder}.` };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return { error: `${p.label}: use a web link starting with https://.` };
  if (!url.hostname.includes(".")) return { error: `${p.label}: that doesn't look like a link. Try ${p.placeholder}.` };
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (p.hosts.length && !p.hosts.some((h) => host === h || host.endsWith(`.${h}`))) {
    return { error: `${p.label}: use a ${p.hosts[0]} link, like ${p.placeholder}.` };
  }
  url.protocol = "https:";
  return { url: url.toString().replace(/\/$/, "") };
}

/** Reads every link field for a profile kind from a form. Field names are "link_<key>". */
export function readLinks(kind: keyof typeof LINK_SETS, fd: FormData): { links: Partial<Record<LinkKey, string>> } | { error: string } {
  const links: Partial<Record<LinkKey, string>> = {};
  for (const key of LINK_SETS[kind]) {
    const r = normalizeLink(key, String(fd.get(`link_${key}`) ?? "").slice(0, 300));
    if ("error" in r) return r;
    if (r.url) links[key] = r.url;
  }
  return { links };
}

/** Short text to show for a link: the handle for social sites, the domain for websites. */
export function linkText(key: LinkKey, url: string): string {
  try {
    const u = new URL(url);
    const path = u.pathname.replace(/\/$/, "").split("/").filter(Boolean);
    if (key === "website" || !path.length) return u.hostname.replace(/^www\./, "") + (key === "website" && path.length ? `/${path.join("/")}` : "");
    const last = path[path.length - 1];
    return key === "x" || key === "instagram" || key === "youtube" ? `@${last.replace(/^@/, "")}` : last;
  } catch {
    return url;
  }
}
