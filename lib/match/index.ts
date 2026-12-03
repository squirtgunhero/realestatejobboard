import { SKILL_BY_LABEL, extractSkills } from "./taxonomy";

export { extractSkills, SKILLS } from "./taxonomy";

export const SENIORITY_ORDER = ["entry", "mid", "senior", "director", "vp", "csuite"] as const;
export type SeniorityLevel = (typeof SENIORITY_ORDER)[number];

export interface CandidateSignal {
  resumeText: string;
  skills: string[];
  seniority: SeniorityLevel | null;
  yearsExperience: number | null;
  location: string;
  openToRemote: boolean;
  segments: string[];
}

export interface JobSignal {
  id: string;
  title: string;
  summary: string;
  description: string;
  skills: string[];
  seniority: SeniorityLevel;
  segment: string;
  workplace: "onsite" | "hybrid" | "remote";
  location: string;
}

export interface MatchResult {
  score: number; // 0–100
  matched: string[];
  missing: string[];
  reasons: string[];
  parts: { skills: number; context: number; level: number; place: number };
}

/* ---------- Resume reading ---------- */

const TITLE_LEVELS: [RegExp, SeniorityLevel][] = [
  [/\b(chief [a-z]+ officer|ceo|coo|cfo|cto|cmo|cpo|cro|president|founder|co-founder|managing partner)\b/i, "csuite"],
  [/\b(vice president|svp|evp|vp)\b/i, "vp"],
  [/\b(director|head of|regional manager|managing broker|broker of record|designated broker)\b/i, "director"],
  [/\b(senior|sr\.?|lead|principal|manager|team leader|supervisor)\b/i, "senior"],
  [/\b(specialist|analyst|coordinator|agent|associate|engineer|designer|representative|officer|processor|administrator)\b/i, "mid"],
  [/\b(assistant|intern|receptionist|trainee|junior|jr\.?)\b/i, "entry"],
];

/** Best-guess seniority from the job titles a resume mentions, capped by experience. */
export function inferSeniority(text: string, years: number | null): SeniorityLevel | null {
  const head = text.slice(0, 2500); // most recent roles sit at the top
  let best: SeniorityLevel | null = null;
  for (const [re, level] of TITLE_LEVELS) {
    if (re.test(head)) {
      best = level;
      break;
    }
  }
  if (years !== null) {
    const byYears: SeniorityLevel =
      years >= 15 ? "vp" : years >= 10 ? "director" : years >= 5 ? "senior" : years >= 2 ? "mid" : "entry";
    if (!best) return byYears;
    // Titles inflate easily; don't let a title outrun experience by more than one step.
    const titleIdx = SENIORITY_ORDER.indexOf(best);
    const yearsIdx = SENIORITY_ORDER.indexOf(byYears);
    if (titleIdx > yearsIdx + 1) return SENIORITY_ORDER[yearsIdx + 1];
    // An early-career title shouldn't sink a long career either.
    if (titleIdx < yearsIdx - 1) return SENIORITY_ORDER[yearsIdx - 1];
  }
  return best;
}

const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11,
};

/** Years of experience: an explicit "12+ years" claim, else the span of dated roles. */
export function inferYears(text: string, now = new Date()): number | null {
  const claim = text.match(/(\d{1,2})\s*\+?\s*(?:years|yrs)(?:\s+of)?\s+(?:[a-z-]+\s+){0,3}(?:experience|in)/i);
  if (claim) return Math.min(45, parseInt(claim[1], 10));

  const range =
    /(?:(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?\s+)?((?:19|20)\d{2})\s*(?:-|–|—|to)\s*(?:(?:(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?\s+)?((?:19|20)\d{2})|present|current|now|today)/gi;
  let earliest = Infinity;
  let latest = -Infinity;
  for (const m of text.matchAll(range)) {
    const start = parseInt(m[2], 10) + (m[1] ? MONTHS[m[1].toLowerCase()] / 12 : 0);
    const end = m[4]
      ? parseInt(m[4], 10) + (m[3] ? MONTHS[m[3].toLowerCase()] / 12 : 0.5)
      : now.getFullYear() + now.getMonth() / 12;
    if (start > end || start < 1960) continue;
    earliest = Math.min(earliest, start);
    latest = Math.max(latest, end);
  }
  if (!Number.isFinite(earliest)) return null;
  return Math.max(0, Math.round(latest - earliest));
}

/** Everything we can read from raw resume text in one pass. */
export function readResume(text: string) {
  const yearsExperience = inferYears(text);
  return {
    skills: extractSkills(text),
    yearsExperience,
    seniority: inferSeniority(text, yearsExperience),
  };
}

/* ---------- Text similarity ---------- */

const STOP = new Set(
  "a an and are as at be by for from has have in into is it its of on or our that the this to was we were will with you your their they them who what when where which while about across after all also any can do each more most new not other over per such than these those through under up very work working role team teams including include strong ability experience years year help".split(
    " ",
  ),
);

function tokens(text: string): string[] {
  return (text.toLowerCase().match(/[a-z][a-z&+.-]{1,}/g) ?? [])
    .map((t) => t.replace(/[.-]+$/, ""))
    .filter((t) => t.length > 2 && !STOP.has(t));
}

function termFreq(text: string): Map<string, number> {
  const tf = new Map<string, number>();
  for (const t of tokens(text)) tf.set(t, (tf.get(t) ?? 0) + 1);
  return tf;
}

/** Cosine similarity of log-scaled term vectors, weighted by inverse document frequency. */
function cosine(a: Map<string, number>, b: Map<string, number>, idf: (t: string) => number): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const [t, c] of a) {
    const w = (1 + Math.log(c)) * idf(t);
    na += w * w;
    const cb = b.get(t);
    if (cb) dot += w * (1 + Math.log(cb)) * idf(t);
  }
  for (const [t, c] of b) {
    const w = (1 + Math.log(c)) * idf(t);
    nb += w * w;
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

/* ---------- Scoring ---------- */

function skillWeight(label: string) {
  return SKILL_BY_LABEL.get(label)?.weight ?? 1;
}

function sameMetro(a: string, b: string): boolean {
  const norm = (s: string) => s.toLowerCase().split(/[,/]/).map((p) => p.trim()).filter(Boolean);
  const pa = norm(a);
  const pb = norm(b);
  if (!pa.length || !pb.length) return false;
  if (pa[0] === pb[0]) return true; // same city
  return false;
}

function sameState(a: string, b: string): boolean {
  const st = (s: string) => s.split(",").map((p) => p.trim().toLowerCase())[1] ?? "";
  const sa = st(a);
  return !!sa && sa === st(b);
}

/**
 * Score one candidate against many jobs. The job set doubles as the corpus for
 * term rarity, so words every posting uses ("real estate") count for little.
 */
export function rankJobs(candidate: CandidateSignal, jobs: JobSignal[]): Map<string, MatchResult> {
  const docs = jobs.map((j) => termFreq(`${j.title} ${j.title} ${j.summary} ${j.description}`));
  const df = new Map<string, number>();
  for (const d of docs) for (const t of d.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  const n = Math.max(docs.length, 1);
  const idf = (t: string) => Math.log(1 + n / (1 + (df.get(t) ?? 0)));
  const resumeTf = termFreq(candidate.resumeText);
  const have = new Set(candidate.skills);

  const out = new Map<string, MatchResult>();
  jobs.forEach((job, i) => {
    out.set(job.id, scoreOne(candidate, have, job, cosine(resumeTf, docs[i], idf)));
  });
  return out;
}

export function scoreMatch(candidate: CandidateSignal, job: JobSignal, corpus: JobSignal[] = [job]): MatchResult {
  const all = corpus.some((j) => j.id === job.id) ? corpus : [...corpus, job];
  return rankJobs(candidate, all).get(job.id)!;
}

function scoreOne(c: CandidateSignal, have: Set<string>, job: JobSignal, sim: number): MatchResult {
  const wanted = job.skills.length ? job.skills : extractSkills(`${job.title} ${job.description}`);
  const matched = wanted.filter((s) => have.has(s));
  const missing = wanted.filter((s) => !have.has(s));
  const totalW = wanted.reduce((a, s) => a + skillWeight(s), 0);
  const gotW = matched.reduce((a, s) => a + skillWeight(s), 0);
  const skills = totalW ? gotW / totalW : 0;

  // Resumes and postings rarely exceed ~0.35 cosine; stretch that range to 0–1.
  const context = Math.min(1, sim / 0.35);

  let level = 0.6;
  if (c.seniority) {
    const gap = SENIORITY_ORDER.indexOf(c.seniority) - SENIORITY_ORDER.indexOf(job.seniority);
    level = gap === 0 ? 1 : gap === 1 ? 0.8 : gap === -1 ? 0.7 : gap > 1 ? 0.45 : 0.2;
  }

  let place = 0.5;
  if (job.workplace === "remote") place = c.openToRemote ? 1 : 0.7;
  else if (c.location && sameMetro(c.location, job.location)) place = 1;
  else if (c.location && sameState(c.location, job.location)) place = job.workplace === "hybrid" ? 0.75 : 0.6;
  else if (c.location) place = 0.25;

  const segmentBonus = c.segments.includes(job.segment) ? 0.03 : 0;
  const raw = 0.5 * skills + 0.25 * context + 0.15 * level + 0.1 * place + segmentBonus;
  const score = Math.max(0, Math.min(99, Math.round(raw * 100)));

  const reasons: string[] = [];
  if (matched.length) {
    const lead = [...matched].sort((a, b) => skillWeight(b) - skillWeight(a)).slice(0, 3);
    reasons.push(`Covers ${matched.length} of ${wanted.length} core skills, including ${listify(lead)}.`);
  } else if (wanted.length) {
    reasons.push(`None of the ${wanted.length} core skills appear on your resume yet.`);
  }
  if (c.seniority) {
    const gap = SENIORITY_ORDER.indexOf(c.seniority) - SENIORITY_ORDER.indexOf(job.seniority);
    if (gap === 0) reasons.push("Your experience level lines up with the role.");
    else if (gap > 1) reasons.push("This role sits well below your current level.");
    else if (gap < -1) reasons.push("The role asks for more seniority than your resume shows.");
  }
  if (place === 1 && job.workplace !== "remote") reasons.push(`You're based near ${job.location.split(",")[0]}.`);
  if (job.workplace === "remote" && c.openToRemote) reasons.push("Fully remote, which you're open to.");
  if (place <= 0.25) reasons.push(`Requires being in or near ${job.location}.`);
  if (context >= 0.6) reasons.push("Your resume uses much of the same language as the posting.");

  return {
    score,
    matched,
    missing,
    reasons,
    parts: {
      skills: round2(skills),
      context: round2(context),
      level: round2(level),
      place: round2(place),
    },
  };
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export function listify(items: string[]): string {
  if (items.length <= 1) return items.join("");
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}
