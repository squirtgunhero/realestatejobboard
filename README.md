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

## Not built yet

- Email (password reset, application notifications, outreach from employers)
- Payments for job posts
- An admin view for moderating companies and posts
- LLM-assisted resume reading on top of the deterministic engine
