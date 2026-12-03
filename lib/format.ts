export const SEGMENT_LABEL: Record<string, string> = {
  brokerage: "Brokerage staff",
  executive: "Executive",
  proptech: "PropTech",
};

export const SEGMENT_BLURB: Record<string, string> = {
  brokerage:
    "Transaction coordinators, office managers, marketing, compliance and agent services. The people who keep a brokerage closing.",
  executive:
    "Managing brokers, regional leaders and the C-suite. Roles that own a P&L, an org chart or a market.",
  proptech:
    "Engineering, product, data, sales and success at the companies building software for real estate.",
};

export const SENIORITY_LABEL: Record<string, string> = {
  entry: "Entry level",
  mid: "Mid level",
  senior: "Senior",
  director: "Director",
  vp: "VP",
  csuite: "C-suite",
};

export const WORKPLACE_LABEL: Record<string, string> = {
  onsite: "On-site",
  hybrid: "Hybrid",
  remote: "Remote",
};

export const KIND_LABEL: Record<string, string> = {
  brokerage: "Brokerage",
  proptech: "PropTech",
  lending: "Lending",
  title: "Title and escrow",
  investment: "Investment",
  other: "Real estate services",
};

export const DEPARTMENTS = [
  "Operations",
  "Transactions and compliance",
  "Agent growth",
  "Marketing",
  "Finance",
  "Leadership",
  "Engineering",
  "Product and design",
  "Data",
  "Sales",
  "Customer success",
  "People",
];

export function salary(min: number | null, max: number | null): string | null {
  const k = (n: number) => (n >= 1000 ? `$${Math.round(n / 1000)}k` : `$${n}`);
  if (min && max) return `${k(min)}–${k(max)}`;
  if (min) return `From ${k(min)}`;
  if (max) return `Up to ${k(max)}`;
  return null;
}

export const EMPLOYMENT_LABEL: Record<string, string> = {
  "full-time": "Full time",
  "part-time": "Part time",
  contract: "Contract",
};

/** Pay written out in full for a job page: "$52,000 to $64,000 a year". */
export function salaryLong(min: number | null, max: number | null): string | null {
  const f = (n: number) => `$${n.toLocaleString("en-US")}`;
  if (min && max) return `${f(min)} to ${f(max)} a year`;
  if (min) return `From ${f(min)} a year`;
  if (max) return `Up to ${f(max)} a year`;
  return null;
}

export function ago(date: Date, now = Date.now()): string {
  const days = Math.floor((now - date.getTime()) / 864e5);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks} ${weeks === 1 ? "week" : "weeks"} ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}
