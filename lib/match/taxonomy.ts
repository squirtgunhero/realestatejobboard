/**
 * Real-estate-specific skill taxonomy. Each skill has a canonical label and the
 * phrases that signal it in a resume or job post. Patterns are matched as whole
 * words, case-insensitive. Weight reflects how much a skill differentiates a
 * candidate (a broker license says more than "Microsoft Office").
 */
export type SkillGroup =
  | "Brokerage operations"
  | "Sales and agent growth"
  | "Licensing"
  | "Leadership and finance"
  | "Marketing"
  | "Technology"
  | "Product and data"
  | "Tools";

export interface SkillDef {
  label: string;
  group: SkillGroup;
  weight: number;
  aliases: string[];
}

export const SKILLS: SkillDef[] = [
  // Brokerage operations
  { label: "Transaction coordination", group: "Brokerage operations", weight: 1.4, aliases: ["transaction coordination", "transaction coordinator", "transaction management", "contract to close", "contract-to-close"] },
  { label: "Brokerage compliance", group: "Brokerage operations", weight: 1.4, aliases: ["compliance review", "file compliance", "brokerage compliance", "compliance audits", "regulatory compliance", "respa"] },
  { label: "Listing management", group: "Brokerage operations", weight: 1.1, aliases: ["listing management", "listing coordination", "listing coordinator", "listing input", "listing agreements"] },
  { label: "MLS", group: "Brokerage operations", weight: 1.1, aliases: ["mls", "multiple listing service", "flexmls", "matrix mls", "stellar mls", "bright mls", "crmls"] },
  { label: "Escrow and closing", group: "Brokerage operations", weight: 1.2, aliases: ["escrow", "closing coordination", "closings", "closing disclosure", "settlement statements", "alta"] },
  { label: "Commission administration", group: "Brokerage operations", weight: 1.2, aliases: ["commission disbursement", "commission processing", "commission administration", "agent payroll", "cda", "commission splits"] },
  { label: "Agent onboarding", group: "Brokerage operations", weight: 1.1, aliases: ["agent onboarding", "onboarding agents", "agent support", "agent services", "agent experience"] },
  { label: "Office management", group: "Brokerage operations", weight: 1.0, aliases: ["office manager", "office management", "office administration", "front desk", "office operations"] },
  { label: "Property management", group: "Brokerage operations", weight: 1.2, aliases: ["property management", "property manager", "lease administration", "tenant relations", "rent collection", "appfolio", "buildium", "yardi"] },
  { label: "Title and settlement", group: "Brokerage operations", weight: 1.2, aliases: ["title insurance", "title examination", "title search", "title officer", "title and escrow", "settlement agent"] },
  { label: "Mortgage operations", group: "Brokerage operations", weight: 1.2, aliases: ["mortgage processing", "loan processing", "loan officer", "underwriting", "encompass", "nmls"] },
  { label: "Relocation", group: "Brokerage operations", weight: 1.0, aliases: ["relocation", "corporate relocation", "referral network"] },

  // Sales and agent growth
  { label: "Agent recruiting", group: "Sales and agent growth", weight: 1.5, aliases: ["agent recruiting", "recruiting agents", "agent recruitment", "talent acquisition", "recruited agents", "agent attraction"] },
  { label: "Agent retention", group: "Sales and agent growth", weight: 1.3, aliases: ["agent retention", "retention", "agent productivity", "agent coaching", "coaching agents"] },
  { label: "Sales coaching", group: "Sales and agent growth", weight: 1.2, aliases: ["sales coaching", "sales training", "coaching program", "training curriculum", "productivity coaching"] },
  { label: "Lead generation", group: "Sales and agent growth", weight: 1.1, aliases: ["lead generation", "lead gen", "lead conversion", "lead routing", "isa", "inside sales"] },
  { label: "Residential sales", group: "Sales and agent growth", weight: 1.1, aliases: ["residential sales", "residential real estate", "buyer representation", "listing agent", "buyer's agent", "buyers agent", "home sales"] },
  { label: "Commercial real estate", group: "Sales and agent growth", weight: 1.3, aliases: ["commercial real estate", "cre", "investment sales", "tenant representation", "landlord representation", "leasing"] },
  { label: "Luxury real estate", group: "Sales and agent growth", weight: 1.1, aliases: ["luxury real estate", "luxury market", "luxury listings", "high-net-worth", "hnw"] },
  { label: "Team leadership", group: "Sales and agent growth", weight: 1.2, aliases: ["team leader", "team lead", "led a team", "managed a team", "sales manager", "managing broker"] },
  { label: "Business development", group: "Sales and agent growth", weight: 1.1, aliases: ["business development", "partnerships", "channel partnerships", "strategic partnerships"] },
  { label: "Enterprise sales", group: "Sales and agent growth", weight: 1.3, aliases: ["enterprise sales", "account executive", "quota", "closed-won", "saas sales", "b2b sales", "pipeline generation"] },
  { label: "Customer success", group: "Sales and agent growth", weight: 1.1, aliases: ["customer success", "account management", "client success", "churn", "net revenue retention", "nrr"] },

  // Licensing
  { label: "Real estate license", group: "Licensing", weight: 1.3, aliases: ["real estate license", "licensed real estate", "licensed agent", "realtor", "salesperson license", "real estate salesperson"] },
  { label: "Broker license", group: "Licensing", weight: 1.7, aliases: ["broker license", "broker's license", "brokers license", "licensed broker", "broker of record", "designated broker", "qualifying broker", "principal broker", "managing broker"] },
  { label: "Notary", group: "Licensing", weight: 0.6, aliases: ["notary", "notary public"] },
  { label: "Industry designations", group: "Licensing", weight: 0.9, aliases: ["crs", "gri", "abr", "ccim", "sior", "crb", "cips", "sres"] },

  // Leadership and finance
  { label: "P&L ownership", group: "Leadership and finance", weight: 1.6, aliases: ["p&l", "profit and loss", "p and l", "pnl", "full p&l", "operating budget"] },
  { label: "Executive leadership", group: "Leadership and finance", weight: 1.5, aliases: ["executive leadership", "c-suite", "chief executive", "chief operating", "chief financial", "chief technology", "chief product", "chief marketing", "president", "ceo", "coo", "cfo", "cto", "cmo", "cpo", "general manager"] },
  { label: "Board relations", group: "Leadership and finance", weight: 1.3, aliases: ["board of directors", "board reporting", "board relations", "investor relations", "board meetings"] },
  { label: "Mergers and acquisitions", group: "Leadership and finance", weight: 1.5, aliases: ["m&a", "mergers and acquisitions", "acquisitions", "post-merger integration", "roll-up"] },
  { label: "Fundraising", group: "Leadership and finance", weight: 1.3, aliases: ["fundraising", "series a", "series b", "venture capital", "capital raise", "private equity"] },
  { label: "Financial planning", group: "Leadership and finance", weight: 1.2, aliases: ["fp&a", "financial planning", "forecasting", "budgeting", "financial modeling", "financial model"] },
  { label: "Accounting", group: "Leadership and finance", weight: 1.1, aliases: ["accounting", "gaap", "month-end close", "reconciliation", "accounts payable", "accounts receivable", "trust accounting", "cpa"] },
  { label: "Strategic planning", group: "Leadership and finance", weight: 1.1, aliases: ["strategic planning", "strategy", "operating plan", "okrs", "go-to-market strategy"] },
  { label: "Franchise operations", group: "Leadership and finance", weight: 1.3, aliases: ["franchise", "franchising", "franchisee", "franchisor", "franchise development"] },
  { label: "Multi-office operations", group: "Leadership and finance", weight: 1.3, aliases: ["multi-office", "multiple offices", "regional operations", "multi-market", "multi-state", "regional director"] },
  { label: "People management", group: "Leadership and finance", weight: 1.0, aliases: ["people management", "direct reports", "managed staff", "hiring and training", "performance management", "hr"] },

  // Marketing
  { label: "Real estate marketing", group: "Marketing", weight: 1.2, aliases: ["listing marketing", "property marketing", "real estate marketing", "brokerage marketing", "agent marketing"] },
  { label: "Brand management", group: "Marketing", weight: 1.0, aliases: ["brand management", "brand strategy", "rebrand", "brand standards"] },
  { label: "Digital marketing", group: "Marketing", weight: 1.0, aliases: ["digital marketing", "paid social", "ppc", "google ads", "facebook ads", "meta ads", "performance marketing"] },
  { label: "Content and social", group: "Marketing", weight: 0.9, aliases: ["social media", "content marketing", "copywriting", "content strategy", "instagram"] },
  { label: "Email marketing", group: "Marketing", weight: 0.8, aliases: ["email marketing", "email campaigns", "drip campaigns", "mailchimp", "newsletter"] },
  { label: "SEO", group: "Marketing", weight: 0.9, aliases: ["seo", "search engine optimization"] },
  { label: "Events", group: "Marketing", weight: 0.8, aliases: ["event planning", "events", "open houses", "broker opens", "agent events"] },
  { label: "Graphic design", group: "Marketing", weight: 0.9, aliases: ["graphic design", "adobe creative suite", "photoshop", "indesign", "illustrator", "figma"] },

  // Technology
  { label: "TypeScript", group: "Technology", weight: 1.2, aliases: ["typescript", "javascript", "node.js", "nodejs"] },
  { label: "React", group: "Technology", weight: 1.2, aliases: ["react", "react native", "next.js", "nextjs"] },
  { label: "Python", group: "Technology", weight: 1.2, aliases: ["python", "django", "fastapi", "pandas"] },
  { label: "Go", group: "Technology", weight: 1.1, aliases: ["golang"] },
  { label: "Cloud infrastructure", group: "Technology", weight: 1.1, aliases: ["aws", "gcp", "azure", "kubernetes", "terraform", "docker"] },
  { label: "APIs and integrations", group: "Technology", weight: 1.1, aliases: ["rest api", "apis", "graphql", "integrations", "webhooks"] },
  { label: "MLS data and IDX", group: "Technology", weight: 1.6, aliases: ["idx", "reso", "rets", "web api", "mls data", "listing data", "mls feeds", "bridge interactive", "spark api"] },
  { label: "Engineering leadership", group: "Technology", weight: 1.3, aliases: ["engineering manager", "engineering leadership", "head of engineering", "vp of engineering", "vp engineering", "tech lead", "staff engineer"] },
  { label: "Security and compliance", group: "Technology", weight: 1.0, aliases: ["soc 2", "soc2", "security", "pii", "data privacy"] },

  // Product and data
  { label: "Product management", group: "Product and data", weight: 1.3, aliases: ["product management", "product manager", "product roadmap", "roadmap", "product discovery", "product strategy"] },
  { label: "UX design", group: "Product and data", weight: 1.1, aliases: ["ux design", "user experience", "ux research", "user research", "product design", "prototyping"] },
  { label: "SQL and analytics", group: "Product and data", weight: 1.1, aliases: ["sql", "analytics", "data analysis", "looker", "tableau", "power bi", "dashboards", "bigquery", "snowflake"] },
  { label: "Machine learning", group: "Product and data", weight: 1.2, aliases: ["machine learning", "ml", "avm", "automated valuation", "llm", "nlp", "data science"] },
  { label: "Market analysis", group: "Product and data", weight: 1.1, aliases: ["market analysis", "comparative market analysis", "cma", "market research", "underwriting models", "pricing analysis"] },
  { label: "Project management", group: "Product and data", weight: 0.9, aliases: ["project management", "pmp", "agile", "scrum", "jira", "asana"] },

  // Tools
  { label: "Dotloop", group: "Tools", weight: 0.9, aliases: ["dotloop"] },
  { label: "SkySlope", group: "Tools", weight: 0.9, aliases: ["skyslope"] },
  { label: "Lone Wolf", group: "Tools", weight: 0.9, aliases: ["lone wolf", "zipform", "transactiondesk", "brokerwolf"] },
  { label: "Brokermint", group: "Tools", weight: 0.9, aliases: ["brokermint", "rezen", "brokerage engine"] },
  { label: "Real estate CRM", group: "Tools", weight: 1.0, aliases: ["follow up boss", "kvcore", "boldtrail", "lofty", "chime", "sierra interactive", "real geeks", "brivity", "moxiworks", "rechat", "cinc", "real estate crm"] },
  { label: "Salesforce", group: "Tools", weight: 1.0, aliases: ["salesforce", "sfdc"] },
  { label: "HubSpot", group: "Tools", weight: 0.9, aliases: ["hubspot"] },
  { label: "QuickBooks", group: "Tools", weight: 0.8, aliases: ["quickbooks", "xero", "netsuite"] },
  { label: "Canva", group: "Tools", weight: 0.6, aliases: ["canva"] },
  { label: "Google Workspace", group: "Tools", weight: 0.4, aliases: ["google workspace", "g suite", "microsoft office", "excel", "ms office"] },
];

export const SKILL_BY_LABEL = new Map(SKILLS.map((s) => [s.label, s]));

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const SKILL_PATTERNS: { skill: SkillDef; re: RegExp }[] = SKILLS.map((skill) => {
  const alts = [...new Set([skill.label.toLowerCase(), ...skill.aliases])]
    .sort((a, b) => b.length - a.length)
    .map(escapeRegex);
  // Word-ish boundaries that tolerate symbols such as "&" and "." inside aliases.
  return { skill, re: new RegExp(`(?<![a-z0-9])(?:${alts.join("|")})(?![a-z0-9])`, "i") };
});

/** Canonical skill labels found in free text, in taxonomy order. */
export function extractSkills(text: string): string[] {
  if (!text) return [];
  const found: string[] = [];
  for (const { skill, re } of SKILL_PATTERNS) {
    if (re.test(text)) found.push(skill.label);
  }
  return found;
}
