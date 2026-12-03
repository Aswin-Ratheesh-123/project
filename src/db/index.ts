import { Pool } from "pg";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { attachDatabasePool } from "@vercel/functions";
import * as schema from "./schema";

type DatabaseInstance = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  pool?: Pool;
  db?: DatabaseInstance;
};

function initDb(): DatabaseInstance {
  if (globalForDb.db) {
    return globalForDb.db;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not configured. Check your .env.local or Vercel environment variables."
    );
  }

  const pool =
    globalForDb.pool ??
    new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30000,
      ssl: connectionString.includes("localhost")
        ? undefined
        : { rejectUnauthorized: false },
    });

  if (process.env.NODE_ENV !== "production") {
    globalForDb.pool = pool;
  } else {
    attachDatabasePool(pool);
  }

  const instance = drizzle(pool, { schema });
  globalForDb.pool = pool;
  globalForDb.db = instance;
  return instance;
}

export const db = new Proxy({} as DatabaseInstance, {
  get(_target, prop, receiver) {
    const instance = initDb();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
