# MAVERIX Jobs

A job board for real estate: brokerage staff, executive and C-suite roles, and proptech companies. Candidates upload a resume and see every open role ranked by fit, with reasons. Employers post roles, review applicants ranked by fit, and see strong matches who haven't applied.

## Run it

```bash
npm install
npx drizzle-kit push      # creates the local database in .pglite/; `npm run dev` also runs this
npm run db:seed           # fictional companies, 23 roles, demo accounts
npm run dev               # http://localhost:3000
```

The database is Postgres. Locally it's PGlite, a full Postgres that runs inside Node and keeps its data in `.pglite/`, so there's nothing to install. PGlite allows one process at a time: stop the dev server before running `npm run db:seed`. To use a real Postgres locally instead, set `DATABASE_URL=postgres://...`.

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

- `taxonomy.ts`: about 70 real-estate skills with aliases (SkySlope, designated broker, P&L ownership, RESO/IDX, commission administration…).
- `index.ts`: reads a resume (skills, years from date ranges, seniority from titles bounded by experience) and scores it against each job:
  - 50% weighted skill coverage of the job's skills
  - 25% TF-IDF similarity between resume and posting, using all open jobs as the corpus
  - 15% seniority fit
  - 10% location and remote fit (+3 if the role is in a segment the candidate wants)

Every score comes with plain-language reasons. Tune weights in `scoreOne`.

## Stack

Next.js 16 (App Router, server actions), Tailwind CSS 4, Drizzle ORM on libSQL/SQLite, `unpdf` and `mammoth` for resume parsing. Styling follows the MAVERIX brand kit: black, oxblood #290E0C, stone #EFEDEB and wordmark red #B72537, with Helvetica Neue (Archivo as the fallback where it isn't installed) and the official wordmark inlined in `components/ui.tsx`. Auth is email and password (scrypt) with database sessions in an httpOnly cookie.

## Deploying

Production runs on Vercel with Supabase Postgres.

1. **Database.** Apply the SQL files in `drizzle/` to the Supabase project in order (SQL editor, or `DATABASE_URL=... npx drizzle-kit migrate`). Then apply `supabase/security.sql`: it turns on row level security for every table, so Supabase's public API (the anon and authenticated keys) can read nothing, and creates the `maverix_app` role the app connects as.
2. **Vercel environment variables:**
   - `DATABASE_URL`: the Supabase transaction pooler (port 6543) with the app role, copy the host from Supabase → Connect → Transaction pooler, e.g. `postgres://maverix_app.<project-ref>:<password>@aws-2-us-east-1.pooler.supabase.com:6543/postgres`
   - `DATA_ENCRYPTION_KEY`: from `npm run key`
3. **Schema changes:** edit `lib/db/schema.ts`, run `npx drizzle-kit generate`, and apply the new file in `drizzle/` to Supabase before deploying the code that needs it.

Resume uploads are capped at 4 MB, under Vercel's 4.5 MB request limit.

## Security

What protects the site and its data, and what's left to the host.

**Accounts**
- Passwords: 10 to 128 characters, common and email-based passwords refused, hashed with scrypt and a per-user salt.
- Sign-in: 5 wrong passwords for one account locks it for 15 minutes; 20 attempts from one address in 15 minutes is the limit; 5 new accounts an hour from one address. Unknown emails take as long to check as real ones, so sign-in doesn't reveal who has an account.
- Sessions: random 256-bit tokens, stored only as hashes, expiring after 14 days. In production the cookie is `__Host-`, HttpOnly, Secure and SameSite=Lax.
- After sign-in, `next` links can only lead to pages on this site.

**Data**
- Resumes (the file and the text read from it) are encrypted in the database with AES-256-GCM, so a copy of the database alone doesn't reveal them. Set `DATA_ENCRYPTION_KEY` (`npm run key` makes one); production refuses to store resumes without it. Back the key up somewhere separate from the database: lose it and the resumes can't be read.
- Who sees what: candidate profiles, photos and resumes go only to the candidate and to employers they applied to or made themselves visible to; company names and logos only to members; each employer only to their own jobs and applicants. Every server action checks the signed-in user itself rather than trusting the page.
- Uploads are checked by content, not name: resumes must really be a PDF, Word file or text; images must be PNG, JPEG or WebP (no SVG). Size limits apply to uploads and every text field.
- `npm run db:seed` refuses to run against anything but a local database, since it wipes data and creates demo accounts with a published password.

**In the browser**
- A Content Security Policy with a fresh nonce per request, so only scripts the server put in the page run. Injected HTML can't run script.
- The site can't be framed (clickjacking), HTTPS is enforced (HSTS), browsers can't guess file types (`nosniff`), and camera, microphone and location access are switched off.
- Server actions only accept requests from this site's own pages (Next.js checks the Origin header).

**Left to the host**
- HTTPS, and a proxy or platform that sets the visitor's address (see below).
- Encryption of the database at rest and backups: Supabase encrypts at rest and backs up daily; point-in-time recovery needs a paid plan.
- Keeping `DATA_ENCRYPTION_KEY` and `DATABASE_URL` in the host's secret settings, never in the repository.
- Firewall and DDoS protection (Vercel Firewall or Cloudflare).

**Not built yet:** email verification and password reset, two-factor sign-in for employers, account deletion and data export for candidates, and an audit log of sign-ins and data access. A professional penetration test before launch is worth it for a site holding resumes.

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
