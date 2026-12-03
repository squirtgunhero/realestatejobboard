import { drizzle as drizzlePg, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * Postgres everywhere. In production DATABASE_URL points at Supabase (use the
 * transaction pooler, port 6543). Without it, local development runs PGlite, a
 * full Postgres inside Node, storing data in ./.pglite; no server to install.
 */
type DB = PostgresJsDatabase<typeof schema>;

const g = globalThis as unknown as { __maverixDb?: DB };

async function connect(): Promise<DB> {
  const url = process.env.DATABASE_URL;
  if (url && /^postgres(ql)?:\/\//.test(url)) {
    const client = postgres(url, {
      // The Supabase transaction pooler doesn't support prepared statements.
      prepare: false,
      max: Number(process.env.DATABASE_POOL_MAX ?? 5),
      ssl: /localhost|127\.0\.0\.1/.test(url) ? false : "require",
    });
    return drizzlePg(client, { schema });
  }
  if (process.env.NODE_ENV === "production" && process.env.VERCEL) {
    const missing = () => {
      throw new Error("DATABASE_URL must point at Postgres in production. Set it in the Vercel project's environment variables.");
    };
    // The build never queries the database, so let it finish; any real use fails with a clear message.
    if (process.env.NEXT_PHASE === "phase-production-build") return new Proxy({} as DB, { get: (_, key) => (key === "then" ? undefined : missing()) });
    missing();
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const dir = url?.startsWith("pglite:") ? url.slice("pglite:".length) : "./.pglite";
  return drizzle(new PGlite(dir), { schema }) as unknown as DB;
}

export const db: DB = g.__maverixDb ?? (g.__maverixDb = await connect());
export { schema };
