// Each test file gets its own throwaway database on the server in TEST_DATABASE_URL
// (or DATABASE_URL, or the local docker-compose default), and drops it afterwards.
import pg from "pg";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DATA_DIR, migrate } from "../src/db.ts";

const BASE = process.env.TEST_DATABASE_URL || process.env.DATABASE_URL || "postgres://analytics:analytics@localhost:5434/analytics";

export type TempDb = { client: pg.Client; url: string; drop: () => Promise<void> };

export async function tempDb(): Promise<TempDb> {
  const name = `data_test_${randomBytes(4).toString("hex")}`;
  const admin = new pg.Client({ connectionString: BASE });
  await admin.connect();
  await admin.query(`create database ${name}`);
  // Supabase has these roles; plain Postgres doesn't (CI creates them the same way).
  for (const r of ["anon", "authenticated"]) {
    await admin.query(`do $$ begin create role ${r} nologin; exception when duplicate_object then null; end $$`);
  }
  await admin.end();
  const u = new URL(BASE);
  u.pathname = `/${name}`;
  const client = new pg.Client({ connectionString: u.toString() });
  await client.connect();
  return {
    client,
    url: u.toString(),
    drop: async () => {
      await client.end();
      const a = new pg.Client({ connectionString: BASE });
      await a.connect();
      await a.query(`drop database if exists ${name} with (force)`);
      await a.end();
    },
  };
}

export async function migratedDb(): Promise<TempDb> {
  const db = await tempDb();
  await migrate(db.client);
  return db;
}

export function fixture(name: string): string {
  return readFileSync(join(DATA_DIR, "test", "fixtures", name), "utf8");
}
