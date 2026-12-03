import assert from "node:assert/strict";
import { test } from "node:test";
import { extractSkills, inferSeniority, inferYears, rankJobs, readResume, type JobSignal } from "./index";

const TC_RESUME = `Dana Ortiz — Austin, TX
Transaction Coordinator, Lakeview Realty Group  2019 – Present
Managed contract-to-close for 400+ residential files a year in SkySlope and Dotloop.
Ran compliance review on every file before commission disbursement. Licensed real estate salesperson.
Office Assistant, Hill Country Homes  2016 – 2019`;

const CEO_RESUME = `Morgan Hale
Chief Operating Officer, Summit Brokerage Partners  2014 – Present
Owned the full P&L across 22 offices in four states. Led three acquisitions and post-merger integration.
Board reporting, franchise development, agent recruiting at scale. Designated broker in Colorado.`;

const jobs: JobSignal[] = [
  {
    id: "tc",
    title: "Transaction Coordinator",
    summary: "Own files from contract to close for a 120-agent brokerage.",
    description: "Coordinate escrow, compliance review and commission disbursement. SkySlope experience preferred.",
    skills: ["Transaction coordination", "Brokerage compliance", "SkySlope", "Commission administration", "Escrow and closing"],
    seniority: "mid",
    segment: "brokerage",
    workplace: "onsite",
    location: "Austin, TX",
  },
  {
    id: "coo",
    title: "Chief Operating Officer",
    summary: "Run operations across a multi-state brokerage.",
    description: "P&L ownership, M&A integration, board reporting, agent recruiting and retention.",
    skills: ["P&L ownership", "Executive leadership", "Mergers and acquisitions", "Board relations", "Multi-office operations"],
    seniority: "csuite",
    segment: "executive",
    workplace: "hybrid",
    location: "Denver, CO",
  },
  {
    id: "eng",
    title: "Senior Software Engineer, MLS Data",
    summary: "Build our listing data pipeline.",
    description: "TypeScript, Python, RESO Web API, AWS.",
    skills: ["TypeScript", "Python", "MLS data and IDX", "Cloud infrastructure"],
    seniority: "senior",
    segment: "proptech",
    workplace: "remote",
    location: "Remote, US",
  },
];

function candidate(text: string, location: string) {
  const r = readResume(text);
  return { resumeText: text, ...r, location, openToRemote: false, segments: [] };
}

test("extracts domain skills with aliases", () => {
  const s = extractSkills(TC_RESUME);
  for (const k of ["Transaction coordination", "SkySlope", "Dotloop", "Brokerage compliance", "Real estate license"]) {
    assert.ok(s.includes(k), `expected ${k} in ${s.join(", ")}`);
  }
  assert.ok(!s.includes("Python"));
});

test("reads years from date ranges and explicit claims", () => {
  assert.equal(inferYears("Agent 2016 – 2019\nTC 2019 – Present", new Date("2026-06-01")), 10);
  assert.equal(inferYears("12+ years of brokerage experience"), 12);
  assert.equal(inferYears("no dates here"), null);
});

test("seniority comes from titles but is capped by experience", () => {
  assert.equal(inferSeniority(CEO_RESUME, 20), "csuite");
  assert.equal(inferSeniority("Founder & CEO, my side project", 1), "mid");
  assert.equal(inferSeniority("Transaction Coordinator", 4), "mid");
  assert.equal(inferSeniority("Escrow Officer 2017 to Present\nEscrow Assistant 2014 to 2017", 12), "senior");
});

test("transaction coordinator ranks the TC job first", () => {
  const r = rankJobs(candidate(TC_RESUME, "Austin, TX"), jobs);
  const tc = r.get("tc")!;
  assert.ok(tc.score > r.get("coo")!.score && tc.score > r.get("eng")!.score);
  assert.ok(tc.score >= 70, `tc score ${tc.score}`);
  assert.ok(tc.matched.includes("SkySlope"));
});

test("operator executive ranks the COO job first", () => {
  const r = rankJobs(candidate(CEO_RESUME, "Denver, CO"), jobs);
  assert.ok(r.get("coo")!.score > r.get("tc")!.score);
  assert.ok(r.get("coo")!.score >= 70, `coo score ${r.get("coo")!.score}`);
});
