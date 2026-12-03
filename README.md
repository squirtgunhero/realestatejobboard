# MAVERIX Jobs

A job board for real estate: brokerage staff, executive and C-suite roles, and proptech companies. Candidates upload a resume and see every open role ranked by fit, with reasons. Employers post roles, review applicants ranked by fit, and see strong matches who haven't applied.

## Run it

```bash
npm install
npx drizzle-kit push      # creates maverix.db (SQLite); `npm run dev` also runs this, so pulled schema changes apply themselves
npm run db:seed           # fictional companies, 23 roles, demo accounts
npm run dev               # http://localhost:3000
```

Demo logins, all with password `maverix-demo`:

| Account | Role |
| --- | --- |
| `employer@example.com` | Employer (Northline Brokerage Group) |
| `dana@example.com` | Candidate, transaction coordinator |
| `morgan@example.com` | Candidate, brokerage COO |
| `sam@example.com` | Candidate, MLS data engineer |

`npm test` runs the matching engine tests. `npm run lint` typechecks.

## What's in it

- **Home** with a no-account "See where you fit" box: paste a few resume lines, get your top three roles.
- **Jobs** with segment, location, workplace and level filters. Signed-in candidates with a resume get a fit column and best-fit sort.
- **Job page** with the candidate's score, the reasons behind it, matched and missing skills, and one-click apply.
- **Candidate dashboard** (`/me`): resume upload (PDF, DOCX, TXT, drag and drop), what was read from it (level, years, skills), top matches, application status, and a profile with a photo, About section and links (LinkedIn, GitHub, X, website).
- **Candidate profile** (`/candidates/[id]`): what employers see. Only the candidate and employers they're visible to (or applied to) can open it, the same rule as the resume and photo.
- **Employer dashboard** (`/employer`): company profile with logo and social links (LinkedIn, Instagram, X, Facebook, YouTube, GitHub), the hiring contact's photo, title and links, posting with a skill picker (auto-filled from the description), applicants ranked by fit with photos, links and resume, plus "strong matches who haven't applied" from candidates who opted in.
- **Companies** directory and company pages with logo, links and the hiring contact, who also appears on each role.

Pictures are PNG, JPG or WebP up to 2 MB, checked by their bytes (SVG is refused), and stored in the database. Links accept a pasted URL or a handle like `@name`, and must point at the right site.

## How matching works

`lib/match/` is plain TypeScript with no external services:

- `taxonomy.ts` — about 70 real-estate skills with aliases (SkySlope, designated broker, P&L ownership, RESO/IDX, commission administration…).
- `index.ts` — reads a resume (skills, years from date ranges, seniority from titles bounded by experience) and scores it against each job:
  - 50% weighted skill coverage of the job's skills
  - 25% TF-IDF similarity between resume and posting, using all open jobs as the corpus
  - 15% seniority fit
  - 10% location and remote fit (+3 if the role is in a segment the candidate wants)

Every score comes with plain-language reasons. Tune weights in `scoreOne`.

## Stack

Next.js 16 (App Router, server actions), Tailwind CSS 4, Drizzle ORM on libSQL/SQLite, `unpdf` and `mammoth` for resume parsing. Styling follows the MAVERIX brand kit: black, oxblood #290E0C, stone #EFEDEB and wordmark red #B72537, with Helvetica Neue (Archivo as the fallback where it isn't installed) and the official wordmark inlined in `components/ui.tsx`. Auth is email and password (scrypt) with database sessions in an httpOnly cookie.

## Deploying

The app runs anywhere Node runs. For serverless hosting (such as Vercel), SQLite files don't persist, so point it at a hosted libSQL database (for example Turso):

```bash
DATABASE_URL=libsql://your-db.turso.io
DATABASE_AUTH_TOKEN=...
```

Then run `npx drizzle-kit push` and optionally `npm run db:seed` against it. Resume files are stored in the database (5 MB limit each).

## Keeping scrapers out

`proxy.ts` checks every page, API and form request before it reaches the app (rules in `lib/bots.ts`):

- Refused: AI crawlers (GPTBot, ClaudeBot, CCBot, PerplexityBot and others), SEO crawlers, headless browsers, scripting tools (curl, wget, Python, Go, Node and so on), and clients that use a browser's name without sending the headers browsers always send.
- Allowed: real browsers; link previews when a job is shared (LinkedIn, Slack, WhatsApp and so on); and search engines, once a reverse and forward DNS lookup shows the request really comes from Google, Bing and the like. Job pages can still be found in search.
- Rate limited: 60 page requests a minute and 900 an hour from one address. Past that, the visitor gets a "slow down" reply for the rest of the window. Link prefetches and images are counted separately or not at all, so ordinary browsing doesn't hit the limit.
- `robots.txt` lets search engines index job pages and tells every other crawler to stay out, and every response carries `X-Robots-Tag: noai, noimageai`.

No site can stop a determined person from copying what a browser shows, so private data relies on sign-in, not on this: candidates and resumes are members-only, and company names are hidden from signed-out visitors.

Settings (environment variables):

| Variable | Default | What it does |
| --- | --- | --- |
| `RATE_LIMIT_PER_MINUTE` | 60 | Page requests per minute from one address |
| `RATE_LIMIT_PER_HOUR` | 900 | Page requests per hour from one address |
| `RATE_LIMIT_PREFETCH_PER_MINUTE` | 400 | Link prefetches per minute |
| `CLIENT_IP_HEADER` | (none) | Header your host puts the visitor's address in, such as `cf-connecting-ip` on Cloudflare. Without it, the last `X-Forwarded-For` entry is used, which is right on Vercel and behind nginx. |
| `SCRAPER_GUARD` | on | Set to `off` to disable, for example when running automated browser tests |

Run the app behind a host or proxy that sets the visitor's address (Vercel, Cloudflare, nginx). Next.js on its own passes through whatever address the client claims, which would let a scraper dodge the rate limit. The limits are counted in memory, per server process; when running several instances, add your host's firewall rate limiting too (Vercel Firewall or Cloudflare rate limiting rules).

## Not built yet

- Email (password reset, application notifications, outreach from employers)
- Payments for job posts
- An admin view for moderating companies and posts
- LLM-assisted resume reading on top of the deterministic engine
