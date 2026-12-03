import "./scripts/load-env";
import { defineConfig } from "drizzle-kit";

// Postgres: Supabase when DATABASE_URL is set, otherwise the local PGlite folder.
const url = process.env.DATABASE_URL;
const remote = !!url && /^postgres(ql)?:\/\//.test(url);

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  ...(remote
    ? { dbCredentials: { url: url! } }
    : { driver: "pglite", dbCredentials: { url: url?.startsWith("pglite:") ? url.slice(7) : "./.pglite" } }),
});
