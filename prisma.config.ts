// Prisma 7 config: the CLI (migrate, db seed, studio) no longer reads
// connection info from schema.prisma. This file replaces that, and env
// vars must be loaded explicitly (Prisma CLI no longer auto-loads .env).
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Falls back to a placeholder so schema-only commands (e.g. `prisma
    // generate` in CI, before any .env exists) don't hard-fail just because
    // env() throws on a fully-unset var. Commands that actually need a
    // connection (migrate, db seed, studio) will fail loudly and correctly
    // if DATABASE_URL isn't a real, reachable database.
    url: process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5432/postgres",
  },
});
