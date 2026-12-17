import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    // biome-ignore lint/style/noNonNullAssertion: only push/migrate/studio connect; `drizzle-kit generate` must keep working without DATABASE_URL, so no throw here
    url: process.env.DATABASE_URL!,
  },
});
