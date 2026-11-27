import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type Sql = ReturnType<typeof postgres>;
type Db = PostgresJsDatabase<typeof schema>;

// One client per process. In dev, hot reloads re-evaluate this module; without
// the global each reload opened another 10-connection pool that was never
// closed, until Postgres refused new clients ("too many clients already").
const globalForDb = globalThis as unknown as { __nevuloSql?: Sql };

const onServer = typeof window === "undefined";

// Guard: Pages Router bundles this into client where DATABASE_URL is absent.
// The db object is never used on the client (server actions handle all
// queries), so there it is an undefined that keeps the server's type: typing
// it `any` would silently untype every query in the codebase.
const sql: Sql = onServer
  ? (globalForDb.__nevuloSql ??
    // biome-ignore lint/style/noNonNullAssertion: the server cannot start without it
    postgres(process.env.DATABASE_URL!, {
      // DB_POOL_MAX is lowered in the Docker build: Next prerenders with one
      // worker per CPU and each opens its own pool against the shared prod DB.
      max: Number(process.env.DB_POOL_MAX) || 10,
      idle_timeout: 20,
      // Columns are `timestamp` (no zone) and read back as UTC, so `now()`
      // defaults must be evaluated in UTC too. A local Postgres defaults to the
      // machine's zone, which made new rows appear hours in the future.
      connection: { TimeZone: "UTC" },
    }))
  : (undefined as unknown as Sql);

if (onServer && process.env.NODE_ENV !== "production") {
  globalForDb.__nevuloSql = sql;
}

export const db: Db = onServer ? drizzle(sql, { schema }) : (undefined as unknown as Db);
