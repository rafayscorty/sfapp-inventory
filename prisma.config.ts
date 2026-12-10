import "dotenv/config";
import { defineConfig } from "prisma/config";

/**
 * Migrations should use a direct (non-pooled) connection when one exists.
 * Vercel's Neon integration provides it as DATABASE_URL_UNPOOLED; the app
 * itself connects with the pooled DATABASE_URL at runtime.
 * The URL is optional here so `prisma generate` (run on `npm install`) works
 * before any database is configured.
 */
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  ...(url ? { datasource: { url } } : {}),
});
