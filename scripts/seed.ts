/**
 * Seeds the database with fictional companies, roles and demo accounts.
 * Every company and person here is invented. Run: npm run db:seed
 */
import "./load-env";
import { db, schema } from "../lib/db";
import { newId, shortId } from "../lib/ids";
import { slugify } from "../lib/format";
import { extractSkills, readResume } from "../lib/match";
import { hashPassword } from "../lib/password";
import type { Job } from "../lib/db/schema";

// The seed wipes every table and creates accounts with a published password, so it
// refuses to touch anything but a local database unless told so explicitly.
const remote = /^postgres(ql)?:\/\//.test(process.env.DATABASE_URL ?? "");
if ((remote || process.env.NODE_ENV === "production") && !process.argv.includes("--wipe-remote-database")) {
  console.error(
    "Refusing to seed: this would delete all data in a non-local database and add demo accounts anyone can sign in to.\n" +
      "If this really is a throwaway demo database, run: npm run db:seed -- --wipe-remote-database",
  );
  process.exit(1);
}

const DEMO_PASSWORD = "maverix-demo";

const companies = {
  harbor: {
    name: "Harbor & Pine Realty",
    kind: "brokerage",
    location: "Charleston, SC",
    website: "https://example.com/harbor-pine",
    size: "180 agents, 6 offices",
    about:
      "Independent residential brokerage across the South Carolina Lowcountry. We run a 70/30 split model with in-house transaction coordination, marketing and closing support so agents can stay in front of clients.",
  },
  northline: {
    name: "Northline Brokerage Group",
    kind: "brokerage",
    location: "Denver, CO",
    website: "https://example.com/northline",
    size: "1,100 agents, 22 offices in 4 states",
    about:
      "Regional brokerage operating in Colorado, Utah, Idaho and Montana. Grown through organic recruiting and four acquisitions since 2019. Backed by a family office with a long horizon.",
  },
  meridian: {
    name: "Meridian Collective",
    kind: "brokerage",
    location: "Austin, TX",
    website: "https://example.com/meridian",
    size: "420 agents, 9 offices",
    about:
      "Texas brokerage built around teams. We give team leaders the operations, lead routing and data they'd otherwise have to build alone.",
  },
  cornerstone: {
    name: "Cornerstone Title & Escrow",
    kind: "title",
    location: "Scottsdale, AZ",
    website: "https://example.com/cornerstone",
    size: "140 employees",
    about: "Title and escrow across Arizona and Nevada, closing about 9,000 residential and commercial files a year.",
  },
  parcel: {
    name: "Parcelworks",
    kind: "proptech",
    location: "Remote, US",
    website: "https://example.com/parcelworks",
    size: "85 employees, Series B",
    about:
      "Back-office software for brokerages: transactions, compliance, commissions and agent billing in one ledger. Used by 600 brokerages and 70,000 agents.",
  },
  listwise: {
    name: "Listwise",
    kind: "proptech",
    location: "New York, NY",
    website: "https://example.com/listwise",
    size: "40 employees, Series A",
    about:
      "We normalize MLS data from 300+ feeds into one clean API, so brokerages and portals can build search, valuation and market reports without wrangling RESO quirks.",
  },
  keyline: {
    name: "Keyline Home Loans",
    kind: "lending",
    location: "Charlotte, NC",
    website: "https://example.com/keyline",
    size: "320 employees",
    about: "Mortgage lender working in joint venture with independent brokerages across the Southeast.",
  },
  stoneridge: {
    name: "Stoneridge Capital Partners",
    kind: "investment",
    location: "Chicago, IL",
    website: "https://example.com/stoneridge",
    size: "Private equity, $2.1B AUM",
    about:
      "Private equity firm investing in residential real estate services: brokerages, title, and the software that runs them. We place operators into portfolio companies.",
  },
} as const;

type CKey = keyof typeof companies;
type Row = [CKey, string, Job["segment"], string, Job["seniority"], Job["workplace"], string, number | null, number | null, string, string, number];

const jobs: Row[] = [
  ["harbor", "Transaction Coordinator", "brokerage", "Transactions and compliance", "mid", "onsite", "Charleston, SC", 52000, 64000,
    "Take residential files from executed contract to closing for a group of 30 agents.",
    `You'll own the file once a contract is signed: deadlines, disclosures, lender and title communication, and making sure nothing slips before closing day.

## What you'll do
- Open and manage 25–40 active files at a time in SkySlope
- Track inspection, appraisal and financing deadlines and keep agents, lenders and the title company aligned
- Run compliance review on every file before it goes to commission disbursement
- Prepare closing packages and confirm settlement statements match the contract

## What we're looking for
- Two or more years as a transaction coordinator or closing assistant
- South Carolina real estate license, or willingness to get one in your first six months
- Comfort with SkySlope or Dotloop and an MLS
- You notice when a date doesn't add up`, 2],
  ["harbor", "Marketing Coordinator", "brokerage", "Marketing", "entry", "hybrid", "Charleston, SC", 45000, 55000,
    "Produce listing marketing, social content and agent events for six offices.",
    `Agents send us a listing on Monday and expect a property site, print pieces and social posts by Wednesday. You'll make that happen.

## What you'll do
- Build listing marketing in Canva and Adobe InDesign from brand templates
- Run the brokerage Instagram and the monthly agent newsletter in Mailchimp
- Plan broker opens and two agent events a quarter

## What we're looking for
- A portfolio of design or social media work, real estate or not
- Comfortable with Canva; InDesign or Photoshop is a plus
- Organized enough to juggle 15 listings in a week`, 5],
  ["harbor", "Office Manager", "brokerage", "Operations", "senior", "onsite", "Mount Pleasant, SC", 60000, 72000,
    "Run our busiest office: front desk, agent onboarding, vendors and the managing broker's calendar.",
    `## What you'll do
- Own agent onboarding: MLS access, board transfer, Follow Up Boss setup and first-week training
- Manage the office budget, vendors and facilities
- Supervise two front desk staff
- Keep commission disbursement requests moving with accounting

## What we're looking for
- Four or more years of office management, ideally in a brokerage
- Comfortable with QuickBooks and a real estate CRM
- Real estate license is a plus`, 9],
  ["northline", "Chief Operating Officer", "executive", "Leadership", "csuite", "hybrid", "Denver, CO", 280000, 360000,
    "Run operations for a 1,100-agent brokerage across four states and integrate the next two acquisitions.",
    `Northline has doubled in four years. Our CEO now needs a COO to own how the company runs, so she can focus on recruiting leaders and capital.

## What you'll own
- **Operations:** the full operating P&L across 22 offices in Colorado, Utah, Idaho and Montana
- **Acquisitions:** integrating each one, from systems and compliance to people and brand
- **Teams:** transaction services, compliance, marketing and technology (about 60 people)
- **Board:** monthly reporting with our CFO

## What we're looking for
- Ten or more years leading multi-office brokerage operations, with P&L ownership
- At least one acquisition integrated end to end
- A broker license in any state, or the ability to become designated broker in Colorado
- You've built a management layer that runs without you in the room`, 1],
  ["northline", "Regional Managing Broker, Utah", "executive", "Leadership", "director", "onsite", "Salt Lake City, UT", 150000, 190000,
    "Lead five Utah offices and 260 agents: recruiting, retention, coaching and compliance.",
    `## What you'll do
- Act as principal broker for our Utah offices and own compliance
- Recruit experienced agents and team leaders; you'll have an annual agent recruiting goal
- Coach office leaders on agent retention and productivity
- Own the regional P&L with support from finance

## What we're looking for
- Utah broker license
- Five or more years managing a brokerage office or region
- A record of agent recruiting you can talk through in numbers`, 4],
  ["northline", "Director of Agent Experience", "brokerage", "Agent growth", "director", "hybrid", "Denver, CO", 125000, 150000,
    "Own agent onboarding, support and retention across 22 offices.",
    `## What you'll do
- Redesign agent onboarding so a new agent is transacting in 30 days
- Lead a team of eight agent services coordinators
- Build the retention dashboard and act on it with regional leaders
- Partner with technology on our CRM rollout (kvCORE to Follow Up Boss)

## What we're looking for
- Six or more years in brokerage operations or agent services, three managing people
- Experience with agent onboarding at scale and a real estate CRM
- Comfortable with data analysis in a spreadsheet or Looker`, 12],
  ["meridian", "Transaction Coordinator", "brokerage", "Transactions and compliance", "mid", "onsite", "Austin, TX", 50000, 62000,
    "Support three high-volume teams from contract to close.",
    `## What you'll do
- Manage contract-to-close on 30+ files at a time in Dotloop
- Keep the title company, lenders and cooperating agents on schedule
- Run file compliance before commission disbursement

## What we're looking for
- Two years of transaction coordination
- Texas real estate license preferred
- Dotloop or SkySlope experience`, 3],
  ["meridian", "Director of Team Operations", "brokerage", "Operations", "director", "hybrid", "Austin, TX", 120000, 145000,
    "Build the operating system our 40 teams run on: lead routing, ISA, CRM and reporting.",
    `## What you'll do
- Own lead routing and the inside sales (ISA) program across 40 teams
- Run our Follow Up Boss instance and team-level dashboards
- Coach team leaders on hiring, sales coaching and productivity

## What we're looking for
- Five or more years running operations for a large real estate team or brokerage
- Deep experience with a real estate CRM and lead conversion
- Team leadership with direct reports`, 7],
  ["meridian", "Head of Brokerage Finance", "executive", "Finance", "vp", "hybrid", "Austin, TX", 170000, 210000,
    "Own FP&A, accounting and trust accounting for a 420-agent brokerage.",
    `## What you'll do
- Lead financial planning, forecasting and the annual operating budget
- Own month-end close, trust accounting and commission splits reporting
- Report to the CEO and present to our board each quarter

## What we're looking for
- CPA preferred
- Eight or more years of finance leadership, ideally in brokerage, franchise or services businesses
- Comfortable with QuickBooks or NetSuite and a real financial model`, 15],
  ["cornerstone", "Escrow Officer", "brokerage", "Transactions and compliance", "senior", "onsite", "Scottsdale, AZ", 70000, 92000,
    "Close residential and light commercial transactions from open order to funding.",
    `## What you'll do
- Manage escrow on 50–70 files a month
- Prepare settlement statements and closing disclosure reconciliation with lenders
- Coordinate signings with notaries and agents

## What we're looking for
- Three or more years as an escrow officer
- Arizona escrow officer license
- Strong title and escrow fundamentals; ALTA statements`, 6],
  ["cornerstone", "Business Development Manager", "brokerage", "Sales", "senior", "hybrid", "Phoenix, AZ", 65000, 85000,
    "Grow title orders from brokerages and agent teams in the Phoenix metro.",
    `## What you'll do
- Build relationships with brokerages, teams and lenders
- Run agent education events and broker opens
- Track pipeline in Salesforce

## What we're looking for
- Three years of business development in title, lending or a brokerage
- An existing network of Phoenix agents
- Comfortable presenting to a room of 40`, 20],
  ["parcel", "Senior Software Engineer, Commissions", "proptech", "Engineering", "senior", "remote", "Remote, US", 175000, 210000,
    "Build the ledger that pays 70,000 agents correctly.",
    `Commission splits get complicated fast: caps, team splits, referral fees, franchise royalties. You'll build the system that calculates and disburses them.

## What you'll do
- Design and ship services in TypeScript and Node.js on AWS
- Model commission plans and the ledger that backs every disbursement
- Build integrations with SkySlope, Dotloop and accounting systems through REST APIs and webhooks

## What we're looking for
- Five or more years of backend engineering
- TypeScript or another typed language; Postgres and SQL
- Experience with financial systems or ledgers is a strong plus`, 2],
  ["parcel", "Product Manager, Compliance", "proptech", "Product and design", "senior", "remote", "Remote, US", 160000, 190000,
    "Own the product brokerages use to review every file before closing.",
    `## What you'll do
- Own the roadmap for compliance review and document management
- Spend time with brokers and compliance teams every week; user research is the job
- Work with engineering and design on discovery and delivery

## What we're looking for
- Four or more years of product management
- Real brokerage operations experience: you've done transaction coordination or compliance review yourself, or worked closely with people who have
- Comfortable with SQL and analytics`, 4],
  ["parcel", "Enterprise Account Executive", "proptech", "Sales", "senior", "remote", "Remote, US", 130000, 150000,
    "Sell Parcelworks to brokerages with 300+ agents. OTE $260k.",
    `## What you'll do
- Run full-cycle enterprise sales with brokerage owners, COOs and CFOs
- Build pipeline at industry conferences and through brokerage partnerships
- Work closely with customer success on rollout plans

## What we're looking for
- Four or more years of B2B SaaS sales with a quota
- You understand brokerage economics: splits, caps and desk fees
- Salesforce`, 8],
  ["parcel", "Customer Success Manager", "proptech", "Customer success", "mid", "remote", "Remote, US", 85000, 105000,
    "Help 80 brokerages get the most out of Parcelworks.",
    `## What you'll do
- Own onboarding and account management for mid-size brokerages
- Run quarterly business reviews and reduce churn
- Turn customer feedback into clear product requests

## What we're looking for
- Two or more years in customer success or account management
- Brokerage operations background preferred: office manager, TC or agent services
- Comfortable with HubSpot or Salesforce`, 11],
  ["parcel", "Chief Financial Officer", "executive", "Finance", "csuite", "remote", "Remote, US", 260000, 320000,
    "Lead finance through our next raise and toward profitability.",
    `## What you'll own
- Financial planning, forecasting and the operating plan
- Fundraising: our Series C process and investor relations
- Board reporting and audit readiness; SOC 2 alongside our CTO

## What we're looking for
- CFO or VP Finance experience at a venture-backed SaaS company
- You've run at least one priced round
- Real estate or fintech experience is a plus`, 18],
  ["listwise", "Senior Data Engineer, MLS Feeds", "proptech", "Data", "senior", "hybrid", "New York, NY", 180000, 215000,
    "Own ingestion and normalization for 300+ MLS feeds.",
    `## What you'll do
- Build and run ingestion from RESO Web API and legacy RETS feeds
- Normalize listing data into one schema and catch bad data before customers do
- Python, SQL and Snowflake on AWS

## What we're looking for
- Five years of data engineering
- MLS, IDX or RESO experience is a big plus
- Comfortable on call for pipelines you own`, 1],
  ["listwise", "Founding Product Designer", "proptech", "Product and design", "senior", "hybrid", "New York, NY", 150000, 180000,
    "Design the dashboard and developer experience for the Listwise API.",
    `## What you'll do
- Own product design end to end: research, prototyping, UI and the design system
- Design for two audiences: brokerage marketers and developers
- Work in Figma with our two engineers and the CEO

## What we're looking for
- Five years of product design, some of it on data-heavy tools
- Comfort talking to customers and running user research
- Real estate familiarity helps`, 10],
  ["listwise", "VP of Engineering", "executive", "Engineering", "vp", "hybrid", "New York, NY", 240000, 290000,
    "Grow engineering from 12 to 30 and keep 300 MLS feeds running.",
    `## What you'll own
- Engineering leadership: hiring, performance management and team structure
- Reliability for our ingestion pipeline and API (SOC 2 Type II this year)
- Technical strategy with the CEO and board

## What we're looking for
- Eight or more years in engineering, three or more leading engineering managers
- Built systems on AWS with Python or TypeScript
- Data-heavy products; MLS data experience is a plus`, 14],
  ["keyline", "Joint Venture Partnerships Director", "executive", "Sales", "director", "hybrid", "Charlotte, NC", 140000, 175000,
    "Launch and run mortgage joint ventures with independent brokerages.",
    `## What you'll do
- Structure joint ventures with brokerage owners (RESPA compliance is part of the job)
- Recruit and support loan officers placed inside partner brokerages
- Own the business development pipeline across the Carolinas and Georgia

## What we're looking for
- Six or more years in mortgage or brokerage business development
- You've worked through RESPA questions with counsel before
- NMLS license a plus`, 5],
  ["keyline", "Loan Processor", "brokerage", "Operations", "mid", "onsite", "Charlotte, NC", 50000, 62000,
    "Move loans from application to clear-to-close inside a partner brokerage.",
    `## What you'll do
- Process 25 loans a month in Encompass
- Collect conditions and work with underwriting
- Keep agents and borrowers informed through closing

## What we're looking for
- Two years of loan processing
- Encompass experience
- Calm under deadline pressure`, 16],
  ["stoneridge", "CEO, Portfolio Brokerage Platform", "executive", "Leadership", "csuite", "hybrid", "Chicago, IL", 350000, 450000,
    "Lead a new brokerage roll-up from three founding firms toward a national platform.",
    `Stoneridge has agreed to acquire three regional brokerages with 2,400 agents combined. We're looking for the CEO who will run them as one company.

## What you'll own
- Strategy, the combined P&L and the integration plan
- Mergers and acquisitions: further add-ons in years two to five
- Building the executive team: COO, CFO and CTO
- Board relations with Stoneridge and the founding owners

## What we're looking for
- Ten or more years as a brokerage or franchise executive, ideally CEO or COO
- You've led a company through acquisitions or a private equity hold
- Credibility with top-producing agents and team leaders`, 3],
  ["stoneridge", "Vice President, Operations (Portfolio)", "executive", "Operations", "vp", "remote", "Remote, US", 210000, 250000,
    "Drive operating improvements across our title and brokerage portfolio companies.",
    `## What you'll do
- Work with portfolio CEOs on operating plans, KPIs and multi-office operations
- Lead post-merger integration on new acquisitions
- Build shared services for transaction coordination and accounting

## What we're looking for
- Eight years of operations leadership in brokerage, title or franchise businesses
- Strong financial modeling and analytics
- Willing to travel two weeks a month`, 21],
];

const candidates = [
  {
    email: "dana@example.com",
    name: "Dana Ortiz",
    headline: "Transaction coordinator, 400+ files a year",
    about:
      "I keep 40 to 60 files moving at once without dropping a date. I'd like to lead a small transaction team at a brokerage that cares about compliance as much as volume.",
    location: "Austin, TX",
    segments: ["brokerage"],
    resume: `Dana Ortiz
Austin, TX

Transaction Coordinator, Lakeview Realty Group, 2019 to Present
- Manage contract-to-close for 400+ residential files a year across 25 agents in SkySlope and Dotloop
- Run compliance review on every file before commission disbursement; cut missing-document rate from 18% to 3%
- Coordinate escrow, title and lender deadlines; prepare closing packages
- Licensed Texas real estate salesperson

Office Assistant, Hill Country Homes, 2016 to 2019
- Front desk, listing input in the MLS, agent onboarding paperwork
- Built listing flyers in Canva

Skills: SkySlope, Dotloop, Matrix MLS, Follow Up Boss, Google Workspace, Excel`,
  },
  {
    email: "morgan@example.com",
    name: "Morgan Hale",
    headline: "Brokerage COO, multi-state operations and M&A",
    about:
      "Operator who has integrated four acquired brokerages and run a P&L across three states. Looking for a COO or president role where the next stage is scale.",
    location: "Denver, CO",
    segments: ["executive"],
    resume: `Morgan Hale
Denver, CO

Chief Operating Officer, Summit Brokerage Partners, 2016 to Present
- Own the full P&L across 18 offices and 900 agents in three states
- Led three acquisitions and post-merger integration of systems, compliance and brand
- Board reporting with the CFO; built the operating plan and OKRs
- Grew agent count 60% through agent recruiting and retention programs

Regional Director, Front Range Realty, 2009 to 2016
- Managing broker for 6 offices; franchise operations and agent coaching

Designated broker, Colorado. CRB designation.`,
  },
  {
    email: "sam@example.com",
    name: "Sam Whitaker",
    headline: "Backend engineer, MLS data and integrations",
    about:
      "I build the pipes that move listing data: RESO Web API, IDX feeds and the cleanup that comes after. Happiest on small teams shipping to agents every week.",
    location: "Brooklyn, NY",
    segments: ["proptech"],
    resume: `Sam Whitaker
Brooklyn, NY

Senior Software Engineer, Homefront Search, 2020 to Present
- Built ingestion for 120 MLS feeds using RESO Web API and RETS in Python
- Designed listing data normalization; Postgres, SQL and Snowflake on AWS
- Led migration of IDX search to TypeScript services

Software Engineer, Ledgerly, 2017 to 2020
- Payments ledger in Node.js and TypeScript; REST APIs and webhooks; SOC 2 work`,
  },
];

async function main() {
  console.log("Resetting tables…");
  for (const t of [schema.rateLimits, schema.savedJobs, schema.applications, schema.jobs, schema.images, schema.companies, schema.profiles, schema.sessions, schema.users]) {
    await db.delete(t);
  }

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const employerId = newId();
  await db.insert(schema.users).values({
    id: employerId,
    email: "employer@example.com",
    name: "Avery Lin",
    title: "Director of Talent",
    passwordHash,
    role: "employer",
  });

  // Each company gets its own owner so the demo employer only manages one.
  const companyIds: Record<string, string> = {};
  for (const [key, c] of Object.entries(companies)) {
    const ownerId = key === "northline" ? employerId : newId();
    if (ownerId !== employerId) {
      await db.insert(schema.users).values({
        id: ownerId,
        email: `${key}@example.com`,
        name: `${c.name} hiring`,
        title: "Recruiting team",
        passwordHash,
        role: "employer",
      });
    }
    const id = newId();
    companyIds[key] = id;
    await db.insert(schema.companies).values({ id, slug: slugify(c.name), ownerId, approvedAt: new Date(), ...c });
  }

  const now = Date.now();
  for (const [ck, title, segment, department, seniority, workplace, location, min, max, summary, description, daysAgo] of jobs) {
    await db.insert(schema.jobs).values({
      id: newId(),
      slug: `${slugify(title)}-${shortId()}`,
      companyId: companyIds[ck],
      title,
      segment,
      department,
      seniority,
      workplace,
      location,
      salaryMin: min,
      salaryMax: max,
      summary,
      description,
      skills: extractSkills(`${title}\n${summary}\n${description}`),
      createdAt: new Date(now - daysAgo * 864e5 - Math.random() * 36e5),
    });
  }

  for (const c of candidates) {
    const id = newId();
    await db.insert(schema.users).values({ id, email: c.email, name: c.name, passwordHash, role: "candidate" });
    const read = readResume(c.resume);
    await db.insert(schema.profiles).values({
      userId: id,
      headline: c.headline,
      about: c.about,
      location: c.location,
      segments: c.segments,
      resumeText: c.resume,
      resumeFileName: `${slugify(c.name)}-resume.txt`,
      resumeMime: "text/plain",
      resumeFile: Buffer.from(c.resume),
      skills: read.skills,
      seniority: read.seniority,
      yearsExperience: read.yearsExperience,
    });
  }

  console.log(`Seeded ${Object.keys(companies).length} companies, ${jobs.length} jobs, ${candidates.length} candidates.`);
  console.log(`Demo logins (password "${DEMO_PASSWORD}"): employer@example.com, dana@example.com, morgan@example.com, sam@example.com`);
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
