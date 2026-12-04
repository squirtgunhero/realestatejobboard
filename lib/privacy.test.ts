import assert from "node:assert/strict";
import { test } from "node:test";
import type { Company } from "./db/schema";
import { REDACTED, maskCompany, maskJob } from "./privacy";

const company: Company = {
  id: "c1",
  slug: "northline-brokerage-group",
  ownerId: "u1",
  name: "Northline Brokerage Group",
  kind: "brokerage",
  location: "Denver, CO",
  website: "https://example.com/northline",
  size: "1,100 agents",
  about: "Regional brokerage.",
  links: { linkedin: "https://linkedin.com/company/northline" },
  logoVersion: 123,
  approvedAt: new Date(),
  createdAt: new Date(),
};

test("masked companies carry nothing that identifies them", () => {
  const m = maskCompany(company);
  const json = JSON.stringify(m).toLowerCase();
  assert.ok(!json.includes("northline"));
  assert.ok(!json.includes("denver"));
  assert.equal(m.logoVersion, null);
  assert.equal(m.ownerId, "");
  assert.equal(m.hidden, true);
  assert.equal(m.kind, "brokerage");
});

test("job text loses every mention of the company, possessives included", () => {
  const job = maskJob({
    title: "Chief Operating Officer",
    summary: "Run operations at Northline Brokerage Group.",
    description: "Northline has doubled in four years. Northline's CEO wants a partner.",
    company,
  });
  const all = `${job.title} ${job.summary} ${job.description}`.toLowerCase();
  assert.ok(!all.includes("northline"));
  assert.equal(job.description.split(REDACTED).length - 1, 2);
  assert.ok(job.summary.includes(REDACTED));
});

test("generic first words are left alone", () => {
  const job = maskJob({
    title: "Escrow Officer",
    summary: "Title work in Arizona.",
    description: "Title and escrow fundamentals.",
    company: { ...company, name: "Title Partners of Arizona", kind: "title" },
  });
  assert.equal(job.summary, "Title work in Arizona.");
});
