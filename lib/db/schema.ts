import { sql } from "drizzle-orm";
import { bigint, boolean, customType, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { decryptBlob, decryptText, encryptBlob, encryptText } from "../crypto";

/** Raw bytes (Postgres bytea). */
const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
  fromDriver: (v) => (Buffer.isBuffer(v) ? v : Buffer.from(v as Uint8Array)),
});

/** Text encrypted at rest (see lib/crypto.ts). Stored as an ordinary TEXT column. */
const encryptedText = customType<{ data: string; driverData: string }>({
  dataType: () => "text",
  toDriver: encryptText,
  fromDriver: decryptText,
});

/** Binary data encrypted at rest. Stored as an ordinary bytea column. */
const encryptedBytes = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
  toDriver: encryptBlob,
  fromDriver: (v) => decryptBlob(Buffer.isBuffer(v) ? v : Buffer.from(v as Uint8Array)),
});

const stamp = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
const createdAt = () => stamp("created_at").notNull().defaultNow();
/** Millisecond version stamps for cache-busting image URLs; too big for a 32-bit integer. */
const version = (name: string) => bigint(name, { mode: "number" });

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["candidate", "employer", "admin"] }).notNull(),
  /** Job title, shown for hiring contacts ("Head of Talent"). */
  title: text("title").notNull().default(""),
  links: jsonb("links").$type<Links>().notNull().default(sql`'{}'::jsonb`),
  /** Set when a profile picture is stored in `images`; bumps on change to bust caches. */
  photoVersion: version("photo_version"),
  createdAt: createdAt(),
});

/** Links keyed by platform (see lib/links.ts), stored as full https URLs. */
export type Links = Partial<Record<string, string>>;

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(), // sha256 of the cookie token
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    expiresAt: stamp("expires_at").notNull(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const companies = pgTable("companies", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  kind: text("kind", { enum: ["brokerage", "proptech", "lending", "title", "investment", "other"] }).notNull(),
  location: text("location").notNull().default(""),
  website: text("website").notNull().default(""),
  size: text("size").notNull().default(""),
  about: text("about").notNull().default(""),
  links: jsonb("links").$type<Links>().notNull().default(sql`'{}'::jsonb`),
  logoVersion: version("logo_version"),
  /** Set by an admin. Until then the company's roles aren't public and it can't browse candidates. */
  approvedAt: stamp("approved_at"),
  createdAt: createdAt(),
});

/** Counters for sign-in and sign-up limits, shared by every server instance. */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: stamp("window_start").notNull(),
  count: integer("count").notNull(),
});

/** Profile pictures and company logos. Key is "user:<id>" or "company:<id>". */
export const images = pgTable("images", {
  id: text("id").primaryKey(),
  mime: text("mime").notNull(),
  data: bytea("data").notNull(),
  updatedAt: stamp("updated_at").notNull().defaultNow(),
});

export const SEGMENTS = ["brokerage", "executive", "proptech"] as const;
export const SENIORITY = ["entry", "mid", "senior", "director", "vp", "csuite"] as const;
export const WORKPLACE = ["onsite", "hybrid", "remote"] as const;
export const EMPLOYMENT = ["full-time", "part-time", "contract"] as const;

export const jobs = pgTable(
  "jobs",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    companyId: text("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    segment: text("segment", { enum: SEGMENTS }).notNull(),
    department: text("department").notNull(),
    seniority: text("seniority", { enum: SENIORITY }).notNull(),
    employmentType: text("employment_type", { enum: EMPLOYMENT }).notNull().default("full-time"),
    workplace: text("workplace", { enum: WORKPLACE }).notNull().default("onsite"),
    location: text("location").notNull(),
    salaryMin: integer("salary_min"),
    salaryMax: integer("salary_max"),
    summary: text("summary").notNull(),
    description: text("description").notNull(),
    skills: jsonb("skills").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    status: text("status", { enum: ["open", "closed"] }).notNull().default("open"),
    createdAt: createdAt(),
  },
  (t) => [index("jobs_status_idx").on(t.status, t.createdAt), index("jobs_company_idx").on(t.companyId)],
);

export const profiles = pgTable("profiles", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  headline: text("headline").notNull().default(""),
  about: text("about").notNull().default(""),
  location: text("location").notNull().default(""),
  seniority: text("seniority", { enum: SENIORITY }),
  yearsExperience: integer("years_experience"),
  segments: jsonb("segments").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  openToRemote: boolean("open_to_remote").notNull().default(true),
  visibleToEmployers: boolean("visible_to_employers").notNull().default(true),
  skills: jsonb("skills").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  resumeText: encryptedText("resume_text").notNull().default(""),
  resumeFileName: text("resume_file_name"),
  resumeMime: text("resume_mime"),
  resumeFile: encryptedBytes("resume_file"),
  updatedAt: stamp("updated_at").notNull().defaultNow(),
});

export const applications = pgTable(
  "applications",
  {
    id: text("id").primaryKey(),
    jobId: text("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    note: text("note").notNull().default(""),
    matchScore: integer("match_score").notNull().default(0),
    status: text("status", { enum: ["new", "reviewing", "interview", "offer", "declined"] })
      .notNull()
      .default("new"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("applications_job_user").on(t.jobId, t.userId), index("applications_user_idx").on(t.userId)],
);

/** Roles a member bookmarked to come back to. */
export const savedJobs = pgTable(
  "saved_jobs",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    jobId: text("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.jobId] })],
);

export type User = typeof users.$inferSelect;
export type Company = typeof companies.$inferSelect;
export type Job = typeof jobs.$inferSelect;
export type Profile = typeof profiles.$inferSelect;
export type Application = typeof applications.$inferSelect;
export type Segment = (typeof SEGMENTS)[number];
export type Seniority = (typeof SENIORITY)[number];
