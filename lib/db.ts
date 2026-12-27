import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema.js";

let db: ReturnType<typeof drizzle<typeof schema>>;

export function getDb() {
  if (!db) {
    const sqlite = new Database(process.env.DATABASE_URL || "./dev.db");
    db = drizzle(sqlite, { schema });
  }
  return db;
}
