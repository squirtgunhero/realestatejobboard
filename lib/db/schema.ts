import { sql } from "drizzle-orm";
import { blob, customType, index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { decryptBlob, decryptText, encryptBlob, encryptText } from "../crypto";

/** Text encrypted at rest (see lib/crypto.ts). Stored as an ordinary TEXT column. */
const encryptedText = customType<{ data: string; driverData: string }>({
  dataType: () => "text",
  toDriver: encryptText,
  fromDriver: decryptText,
});

/** Binary data encrypted at rest. Stored as an ordinary BLOB column. */
const encryptedBlob = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "blob",
  toDriver: encryptBlob,
  fromDriver: (v) => decryptBlob(Buffer.isBuffer(v) ? v : Buffer.from(v as ArrayBuffer)),
});

const createdAt = () =>
  integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`);

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["candidate", "employer", "admin"] }).notNull(),
  /** Job title, shown for hiring contacts ("Head of Talent"). */
  title: text("title").notNull().default(""),
  links: text("links", { mode: "json" }).$type<Links>().notNull().default(sql`'{}'`),
  /** Set when a profile picture is stored in `images`; bumps on change to bust caches. */
  photoVersion: integer("photo_version"),
  createdAt: createdAt(),
});

/** Links keyed by platform (see lib/links.ts), stored as full https URLs. */
export type Links = Partial<Record<string, string>>;

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(), // sha256 of the cookie token
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
});

export const companies = sqliteTable("companies", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  kind: text("kind", { enum: ["brokerage", "proptech", "lending", "title", "investment", "other"] }).notNull(),
  location: text("location").notNull().default(""),
  website: text("website").notNull().default(""),
  size: text("size").notNull().default(""),
  about: text("about").notNull().default(""),
  links: text("links", { mode: "json" }).$type<Links>().notNull().default(sql`'{}'`),
  logoVersion: integer("logo_version"),
  createdAt: createdAt(),
});

/** Profile pictures and company logos. Key is "user:<id>" or "company:<id>". */
export const images = sqliteTable("images", {
  id: text("id").primaryKey(),
  mime: text("mime").notNull(),
  data: blob("data", { mode: "buffer" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
});

export const SEGMENTS = ["brokerage", "executive", "proptech"] as const;
export const SENIORITY = ["entry", "mid", "senior", "director", "vp", "csuite"] as const;
export const WORKPLACE = ["onsite", "hybrid", "remote"] as const;
export const EMPLOYMENT = ["full-time", "part-time", "contract"] as const;

export const jobs = sqliteTable(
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
    skills: text("skills", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
    status: text("status", { enum: ["open", "closed"] }).notNull().default("open"),
    createdAt: createdAt(),
  },
  (t) => [index("jobs_status_idx").on(t.status, t.createdAt), index("jobs_company_idx").on(t.companyId)],
);

export const profiles = sqliteTable("profiles", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  headline: text("headline").notNull().default(""),
  about: text("about").notNull().default(""),
  location: text("location").notNull().default(""),
  seniority: text("seniority", { enum: SENIORITY }),
  yearsExperience: integer("years_experience"),
  segments: text("segments", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
  openToRemote: integer("open_to_remote", { mode: "boolean" }).notNull().default(true),
  visibleToEmployers: integer("visible_to_employers", { mode: "boolean" }).notNull().default(true),
  skills: text("skills", { mode: "json" }).$type<string[]>().notNull().default(sql`'[]'`),
  resumeText: encryptedText("resume_text").notNull().default(""),
  resumeFileName: text("resume_file_name"),
  resumeMime: text("resume_mime"),
  resumeFile: encryptedBlob("resume_file"),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
});

export const applications = sqliteTable(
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
  (t) => [uniqueIndex("applications_job_user").on(t.jobId, t.userId)],
);

/** Roles a member bookmarked to come back to. */
export const savedJobs = sqliteTable(
  "saved_jobs",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    jobId: text("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("saved_jobs_user_job").on(t.userId, t.jobId)],
);

export type User = typeof users.$inferSelect;
export type Company = typeof companies.$inferSelect;
export type Job = typeof jobs.$inferSelect;
export type Profile = typeof profiles.$inferSelect;
export type Application = typeof applications.$inferSelect;
export type Segment = (typeof SEGMENTS)[number];
export type Seniority = (typeof SENIORITY)[number];
