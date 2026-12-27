import { Database } from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

let db: ReturnType<typeof drizzle<typeof schema>>;

export function getDb() {
  if (!db) {
    const sqlite = new Database(process.env.DATABASE_URL || "./dev.db");
    db = drizzle(sqlite, { schema });
  }
  return db;
}

export type Db = typeof db;
export type Schema = typeof schema;
