import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Guard: Pages Router bundles this into client where DATABASE_URL is absent.
// The db object is never used on the client (server actions handle all queries),
// so it's typed as always present.
const isServer = typeof window === "undefined";
const sql = isServer ? postgres(process.env.DATABASE_URL!, { max: 10 }) : undefined;
export const db = (isServer ? drizzle(sql!, { schema }) : undefined) as ReturnType<
  typeof drizzle<typeof schema>
>;
