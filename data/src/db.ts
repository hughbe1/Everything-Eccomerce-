import pg from "pg";
import { readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "..");
export const REPO_ROOT = join(DATA_DIR, "..");
export const MIGRATIONS_DIR = join(DATA_DIR, "migrations");

const LOCAL_DEFAULT = "postgres://analytics:analytics@localhost:5434/analytics";

export function databaseUrl(): string {
  return process.env.DATABASE_URL || LOCAL_DEFAULT;
}

export async function connect(url = databaseUrl()): Promise<pg.Client> {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  return client;
}

export function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

export function migrationFiles(dir = MIGRATIONS_DIR): string[] {
  return readdirSync(dir)
    .filter((f) => /^\d{4}_.+\.sql$/.test(f))
    .sort();
}

export type MigrationResult = { file: string; action: "applied" | "reapplied" | "unchanged" };

/**
 * Applies every numbered migration in order (0001 from the waitlist agent included, when present).
 * All our migrations are idempotent, so a changed file is simply applied again.
 * Bookkeeping lives in analytics.schema_migrations.
 */
export async function migrate(client: pg.Client, dir = MIGRATIONS_DIR): Promise<MigrationResult[]> {
  await client.query(`create schema if not exists analytics;
    create table if not exists analytics.schema_migrations (
      filename text primary key, checksum text not null, applied_at timestamptz not null default now())`);
  const done = new Map<string, string>(
    (await client.query("select filename, checksum from analytics.schema_migrations")).rows.map((r) => [r.filename, r.checksum]),
  );
  const results: MigrationResult[] = [];
  // Once one file is (re)applied, every later file is re-applied too: later files adjust objects
  // that earlier files create with CREATE OR REPLACE (e.g. 0006 marks 0002's functions SECURITY DEFINER).
  let cascade = false;
  for (const file of migrationFiles(dir)) {
    const sql = readFileSync(join(dir, file), "utf8");
    const sum = sha256(sql);
    const previous = done.get(file);
    if (previous === sum && !cascade) {
      results.push({ file, action: "unchanged" });
      continue;
    }
    await client.query("begin");
    try {
      await client.query(sql);
      await client.query(
        `insert into analytics.schema_migrations (filename, checksum) values ($1, $2)
         on conflict (filename) do update set checksum = excluded.checksum, applied_at = now()`,
        [file, sum],
      );
      await client.query("commit");
    } catch (err) {
      await client.query("rollback");
      throw new Error(`Migration ${file} failed: ${(err as Error).message}`);
    }
    cascade = true;
    results.push({ file, action: previous ? "reapplied" : "applied" });
  }
  return results;
}

export async function refreshSourceViews(client: pg.Client): Promise<string[]> {
  const { rows } = await client.query("select analytics.refresh_source_views() as line");
  return rows.map((r) => r.line as string);
}
