import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { __maverixClient?: ReturnType<typeof createClient> };

const client =
  globalForDb.__maverixClient ??
  createClient({
    url: process.env.DATABASE_URL ?? "file:maverix.db",
    authToken: process.env.DATABASE_AUTH_TOKEN,
  });

if (process.env.NODE_ENV !== "production") globalForDb.__maverixClient = client;

export const db = drizzle(client, { schema });
export { schema };
