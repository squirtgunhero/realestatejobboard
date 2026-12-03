/** Loads .env and .env.local the way Next.js does, so scripts see the same settings as the app. Import first. */
import { existsSync } from "node:fs";

for (const file of [".env.local", ".env"]) {
  // Earlier files win: process.loadEnvFile doesn't overwrite variables already set.
  if (existsSync(file)) process.loadEnvFile(file);
}
