// Reads the markdown sources, parses them and upserts rows idempotently.
// Running it twice in a row changes nothing the second time (every count is "unchanged").
import type pg from "pg";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import {
  mergeExperiments, parseDecisions, parseExperimentFile, parseLearnings, parseRegistry, type Skipped,
} from "./ledgers.ts";
import { parseCompetitors, parseTikTokShop, parseUnitEconomics } from "./research.ts";

export type TableCount = { table: string; inserted: number; updated: number; unchanged: number };
export type ImportReport = { counts: TableCount[]; skipped: Skipped[]; notes: string[] };

/**
 * Upsert rows. Only rows whose values differ are written (so updated/unchanged counts are exact).
 * `key` = conflict columns; every other column in `cols` is compared and updated.
 */
export async function upsert(
  client: pg.Client, table: string, cols: string[], key: string[], rows: Record<string, unknown>[],
): Promise<TableCount> {
  const count: TableCount = { table, inserted: 0, updated: 0, unchanged: 0 };
  const rest = cols.filter((c) => !key.includes(c));
  for (const row of rows) {
    const values = cols.map((c) => row[c] ?? null);
    const params = cols.map((_, i) => `$${i + 1}`).join(", ");
    const sql = `insert into ${table} as t (${cols.join(", ")}) values (${params})
      on conflict (${key.join(", ")}) do update set ${rest.map((c) => `${c} = excluded.${c}`).join(", ")}
      where (${rest.map((c) => `t.${c}`).join(", ")}) is distinct from (${rest.map((c) => `excluded.${c}`).join(", ")})
      returning (xmax = 0) as inserted`;
    const res = await client.query(sql, values);
    if (res.rowCount === 0) count.unchanged++;
    else if (res.rows[0].inserted) count.inserted++;
    else count.updated++;
  }
  return count;
}

export type Sources = {
  repoRoot: string;
  /** Git ref to read research/inspiration from when it isn't in the working tree. */
  researchRef?: string;
};

function readResearch(src: Sources, name: string, notes: string[]): string | null {
  const local = join(src.repoRoot, "research", "inspiration", name);
  if (existsSync(local)) return readFileSync(local, "utf8");
  if (!src.researchRef) return null;
  try {
    const text = execFileSync("git", ["show", `${src.researchRef}:research/inspiration/${name}`], {
      cwd: src.repoRoot, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
    });
    const note = `research/inspiration/${name} read from ${src.researchRef} (not in the working tree)`;
    if (!notes.includes(note)) notes.push(note);
    return text;
  } catch {
    return null;
  }
}

export async function runImport(client: pg.Client, src: Sources, opts: { dryRun?: boolean } = {}): Promise<ImportReport> {
  const report: ImportReport = { counts: [], skipped: [], notes: [] };
  const read = (rel: string) => readFileSync(join(src.repoRoot, rel), "utf8");
  const pillars = new Map<string, string>(
    (await client.query("select store_id, pillar from analytics.stores")).rows.map((r) => [r.store_id, r.pillar]),
  );
  const pillar = (s: string) => pillars.get(s) ?? "other";

  // ---------------------------------------------------------------- ledgers
  const reg = parseRegistry(read("experiments/REGISTRY.md"));
  report.skipped.push(...reg.skipped);
  const expDir = join(src.repoRoot, "experiments");
  const expFiles = readdirSync(expDir).filter((f) => /^EXP-\d{3,}.*\.md$/.test(f)).sort();
  const parsedFiles = expFiles.map((f) => parseExperimentFile(readFileSync(join(expDir, f), "utf8"), `experiments/${f}`));
  for (const p of parsedFiles) report.skipped.push(...p.skipped);
  const experiments = mergeExperiments(reg.rows, parsedFiles).map((r) => ({ ...r, pillar: pillar(r.store_id) }));
  const variants = parsedFiles.flatMap((p) => p.variants).filter((v) => experiments.some((e) => e.exp_id === v.exp_id));

  const learn = parseLearnings(read("learnings/LEARNINGS.md"));
  report.skipped.push(...learn.skipped);
  const learnings = learn.rows.map((r) => ({ ...r, pillar: pillar(r.store_id) }));

  const dec = parseDecisions(read("decisions/DECISIONS.md"));
  report.skipped.push(...dec.skipped);
  const decisions = dec.rows.map((r) => ({ ...r, pillar: pillar(r.store_id) }));

  // ---------------------------------------------------------------- research (A8)
  const comp = readResearch(src, "competitors.md", report.notes);
  const tik = readResearch(src, "tiktok-shop.md", report.notes);
  const sup = readResearch(src, "suppliers.md", report.notes);
  const c = comp ? parseCompetitors(comp) : null;
  const t = tik ? parseTikTokShop(tik) : null;
  const u = sup ? parseUnitEconomics(sup) : null;
  for (const [name, parsed] of [["competitors.md", c], ["tiktok-shop.md", t], ["suppliers.md", u]] as const) {
    if (!parsed) report.skipped.push({ file: `research/inspiration/${name}`, line: 0, reason: "file not found (working tree or research ref)" });
    else report.skipped.push(...parsed.skipped);
  }

  if (opts.dryRun) {
    report.notes.push(
      `dry run: ${experiments.length} experiments, ${variants.length} variants, ${learnings.length} learnings, ${decisions.length} decisions, ` +
      `${c?.competitors.length ?? 0} competitors, ${c?.signals.length ?? 0} signals, ${t?.benchmarks.length ?? 0} benchmarks, ${u?.rows.length ?? 0} unit economics rows`,
    );
    return report;
  }

  await client.query("begin");
  try {
    report.counts.push(await upsert(client, "analytics.experiments",
      ["exp_id", "name", "store_id", "pillar", "stage", "channel", "ice", "status", "started_on", "ended_on", "result", "learning_id", "source_file", "row_hash"],
      ["exp_id"], experiments));
    report.counts.push(await upsert(client, "analytics.experiment_variants",
      ["exp_id", "variant", "is_control", "units", "conversions", "spend_gbp", "revenue_gbp", "note"],
      ["exp_id", "variant"], variants));
    report.counts.push(await upsert(client, "analytics.learnings",
      ["learning_id", "learned_on", "store_id", "pillar", "stage", "tags", "outcome", "learning", "evidence", "applies_when", "source_file", "row_hash"],
      ["learning_id"], learnings));
    report.counts.push(await upsert(client, "analytics.decisions",
      ["decision_id", "decided_on", "store_id", "pillar", "decision", "why", "alternatives", "revisit_when", "status", "status_text", "source_file", "row_hash"],
      ["decision_id"], decisions));
    if (c) {
      report.counts.push(await upsert(client, "analytics.competitors",
        ["competitor_id", "name", "url", "segment", "store_id", "pillar", "review_rating", "review_count", "review_source",
          "score_reviews", "score_marketing", "score_store", "verdict", "checked_at", "source_file"],
        ["competitor_id"], c.competitors.map((r) => ({ ...r, pillar: pillar(r.store_id) }))));
      report.counts.push(await upsert(client, "analytics.competitor_signals",
        ["competitor_id", "signal", "value_num", "value_text", "source", "checked_at", "confidence", "is_vendor_reported"],
        ["competitor_id", "signal", "checked_at", "source"], c.signals));
    }
    if (t) {
      report.counts.push(await upsert(client, "analytics.benchmarks",
        ["metric", "value", "unit", "segment", "subject", "market", "source_url", "source_note", "checked_at", "confidence",
          "is_vendor_reported", "source_file", "natural_key"],
        ["natural_key"], t.benchmarks));
    }
    if (u) {
      report.counts.push(await upsert(client, "analytics.unit_economics",
        ["product", "sku", "store_id", "pillar", "channel", "scenario", "valid_from", "price_gbp", "landed_cost_gbp", "shipping_gbp",
          "payment_fee_gbp", "marketplace_fee_gbp", "dice_cost_gbp", "contribution_gbp", "source", "source_file"],
        ["product", "sku", "channel", "scenario", "valid_from"], u.rows.map((r) => ({ ...r, pillar: pillar(r.store_id) }))));
    }
    await client.query("commit");
  } catch (err) {
    await client.query("rollback");
    throw err;
  }
  return report;
}
