// Parsers for the three markdown ledgers (experiments/REGISTRY.md + EXP-###.md,
// learnings/LEARNINGS.md, decisions/DECISIONS.md). Pure functions: text in, rows out.
import { firstDate, isPlaceholder, parseNumber, parseTables, plain, rowObject } from "./markdown.ts";
import { sha256 } from "../db.ts";

export type Skipped = { file: string; line: number; reason: string };

export const KNOWN_STORES = ["all", "sleep", "studio", "ritual", "apparel"] as const;

export function storeFrom(text: string): string | null {
  const t = plain(text).toLowerCase();
  if (!t || /^(all|both|portfolio|all stores)$/.test(t)) return "all";
  const hit = KNOWN_STORES.find((s) => t === s || t.startsWith(`${s} `) || t.startsWith(`${s}(`));
  return hit ?? null;
}

const STATUS_WORDS: [RegExp, string][] = [
  [/🟦|\bplanned\b|\bbacklog\b/i, "planned"],
  [/▶️|▶|\brunning\b|\blive\b/i, "running"],
  [/✅|\bwin\b/i, "win"],
  [/🟨|\bdirectional\b/i, "directional"],
  [/❌|\bloss\b/i, "loss"],
  [/⚪|\binconclusive\b/i, "inconclusive"],
];

export function experimentStatus(text: string): string | null {
  for (const [re, s] of STATUS_WORDS) if (re.test(text)) return s;
  return null;
}

export function learningOutcome(text: string): string | null {
  if (/✅|\bwin\b/i.test(text)) return "win";
  if (/🟨|directional/i.test(text)) return "directional";
  if (/❌|\bloss\b/i.test(text)) return "loss";
  if (/⚠️|⚠|gotcha/i.test(text)) return "gotcha";
  return null;
}

export function decisionStatus(text: string): string {
  const t = plain(text);
  const m = /\b(Accepted|Proposed|Reversed|Rejected|Superseded)\b/i.exec(t);
  return m ? m[1].toLowerCase() : "other";
}

function hashRow(o: Record<string, unknown>): string {
  return sha256(JSON.stringify(o));
}

// ------------------------------------------------------------------ experiments
export type ExperimentRow = {
  exp_id: string;
  name: string;
  store_id: string;
  stage: string | null;
  channel: string | null;
  ice: number | null;
  status: string;
  started_on: string | null;
  ended_on: string | null;
  result: string | null;
  learning_id: string | null;
  source_file: string;
  row_hash: string;
};

export type VariantRow = {
  exp_id: string;
  variant: string;
  is_control: boolean;
  units: number | null;
  conversions: number | null;
  spend_gbp: number | null;
  revenue_gbp: number | null;
  note: string | null;
};

export function parseRegistry(md: string, file = "experiments/REGISTRY.md") {
  const rows: ExperimentRow[] = [];
  const skipped: Skipped[] = [];
  const table = parseTables(md).find((t) => t.headers.map(plain).includes("ID") && t.headers.map(plain).includes("Status"));
  if (!table) return { rows, skipped: [{ file, line: 0, reason: "no registry table (ID | ... | Status) found" }] };
  for (const r of table.rows) {
    const o = rowObject(table.headers, r.cells);
    const id = plain(o["ID"]);
    if (isPlaceholder(id)) continue; // the "— | — | ..." example row
    if (!/^EXP-\d{3,}$/.test(id)) {
      skipped.push({ file, line: r.line, reason: `ID "${id}" is not EXP-###` });
      continue;
    }
    const store = storeFrom(o["Store"] ?? "");
    const status = experimentStatus(o["Status"] ?? "");
    if (!store) {
      skipped.push({ file, line: r.line, reason: `${id}: unknown store "${plain(o["Store"] ?? "")}"` });
      continue;
    }
    if (!status) {
      skipped.push({ file, line: r.line, reason: `${id}: unknown status "${plain(o["Status"] ?? "")}"` });
      continue;
    }
    const row = {
      exp_id: id,
      name: plain(o["Name"] ?? id) || id,
      store_id: store,
      stage: isPlaceholder(o["Stage"]) ? null : plain(o["Stage"]),
      channel: null as string | null,
      ice: isPlaceholder(o["ICE"]) ? null : parseNumber(o["ICE"]),
      status,
      started_on: firstDate(o["Start"] ?? ""),
      ended_on: firstDate(o["End"] ?? ""),
      result: isPlaceholder(o["Result (1 line)"] ?? o["Result"]) ? null : plain(o["Result (1 line)"] ?? o["Result"] ?? ""),
      learning_id: (/L-\d{3,}/.exec(o["Learning ID"] ?? "") ?? [null])[0],
      source_file: file,
      row_hash: "",
    };
    rows.push(row);
  }
  return { rows, skipped };
}

/**
 * Reads one EXP-###.md (experiments/_TEMPLATE.md format). Returns the fields it can fill and any
 * variant results written as "conversions / units" in the Primary metric column, e.g. "42 / 2,100".
 */
export function parseExperimentFile(md: string, file: string) {
  const skipped: Skipped[] = [];
  const title = /^#\s+(EXP-\d{3,})\s*[:\-–]\s*(.+)$/m.exec(md);
  if (!title) return { fields: null, variants: [] as VariantRow[], skipped: [{ file, line: 1, reason: "no '# EXP-###: name' title" }] };
  const expId = title[1];
  const tables = parseTables(md);
  const fields: Partial<ExperimentRow> & { exp_id: string } = { exp_id: expId, name: plain(title[2]) };
  const fieldTable = tables.find((t) => plain(t.headers[0] ?? "") === "Field");
  if (fieldTable) {
    for (const r of fieldTable.rows) {
      const key = plain(r.cells[0] ?? "").toLowerCase();
      const val = r.cells[1] ?? "";
      // Skip the template's unfilled choices ("sleep / apparel / all", "YYYY-MM-DD", "a · b").
      if (isPlaceholder(val) || / \/ |YYYY|·/.test(plain(val))) continue;
      if (key === "store") fields.store_id = storeFrom(val) ?? undefined;
      if (key === "funnel stage") fields.stage = plain(val);
      if (key === "channel") fields.channel = plain(val);
      if (key === "status") fields.status = experimentStatus(val) ?? undefined;
      if (key.startsWith("start")) {
        const dates = plain(val).match(/20\d{2}-\d{2}-\d{2}/g) ?? [];
        if (dates[0]) fields.started_on = dates[0];
        if (dates[1]) fields.ended_on = dates[1];
      }
      if (key === "ice score") {
        const m = /=\s*([\d.]+)/.exec(val);
        if (m) fields.ice = Number(m[1]);
      }
    }
  }
  const variants: VariantRow[] = [];
  const results = tables.find((t) => /^results$/i.test(t.heading) && plain(t.headers[0] ?? "") === "Variant");
  if (results) {
    for (const r of results.rows) {
      const o = rowObject(results.headers, r.cells);
      const name = plain(o["Variant"] ?? "");
      if (isPlaceholder(name)) continue;
      const primary = plain(o["Primary metric"] ?? "");
      const spendUnits = plain(o["Spend/visitors"] ?? "");
      const frac = /([\d,]+(?:\.\d+)?)\s*\/\s*([\d,]+(?:\.\d+)?)/.exec(primary);
      if (!frac) {
        skipped.push({ file, line: r.line, reason: `variant ${name}: Primary metric "${primary}" is not "conversions / units"` });
        continue;
      }
      const spend = /£\s*([\d,]+(?:\.\d+)?)/.exec(spendUnits);
      variants.push({
        exp_id: expId,
        variant: name.split(/\s|\(/)[0],
        is_control: /control/i.test(name) || /^A\b/.test(name),
        conversions: Number(frac[1].replace(/,/g, "")),
        units: Number(frac[2].replace(/,/g, "")),
        spend_gbp: spend ? Number(spend[1].replace(/,/g, "")) : null,
        revenue_gbp: null,
        note: plain(o["Secondary"] ?? "") || null,
      });
    }
  }
  return { fields, variants, skipped };
}

/** Registry rows enriched by the EXP files. The registry wins for status/result; the file adds the rest. */
export function mergeExperiments(registry: ExperimentRow[], files: ReturnType<typeof parseExperimentFile>[]): ExperimentRow[] {
  const byId = new Map(registry.map((r) => [r.exp_id, { ...r }]));
  for (const f of files) {
    if (!f.fields) continue;
    const r = byId.get(f.fields.exp_id);
    if (!r) {
      if (f.fields.store_id && f.fields.status) {
        byId.set(f.fields.exp_id, {
          exp_id: f.fields.exp_id, name: f.fields.name ?? f.fields.exp_id, store_id: f.fields.store_id,
          stage: f.fields.stage ?? null, channel: f.fields.channel ?? null, ice: f.fields.ice ?? null,
          status: f.fields.status, started_on: f.fields.started_on ?? null, ended_on: f.fields.ended_on ?? null,
          result: null, learning_id: null, source_file: `experiments/${f.fields.exp_id}*.md`, row_hash: "",
        });
      }
      continue;
    }
    r.channel = r.channel ?? f.fields.channel ?? null;
    r.stage = r.stage ?? f.fields.stage ?? null;
    r.ice = r.ice ?? f.fields.ice ?? null;
    r.started_on = r.started_on ?? f.fields.started_on ?? null;
    r.ended_on = r.ended_on ?? f.fields.ended_on ?? null;
  }
  return [...byId.values()].map((r) => ({ ...r, row_hash: hashRow({ ...r, row_hash: undefined }) }));
}

// ------------------------------------------------------------------ learnings
export type LearningRow = {
  learning_id: string;
  learned_on: string | null;
  store_id: string;
  stage: string | null;
  tags: string[];
  outcome: string;
  learning: string;
  evidence: string | null;
  applies_when: string | null;
  source_file: string;
  row_hash: string;
};

export function parseLearnings(md: string, file = "learnings/LEARNINGS.md") {
  const rows: LearningRow[] = [];
  const skipped: Skipped[] = [];
  for (const t of parseTables(md)) {
    const h = t.headers.map(plain);
    if (!(h.includes("ID") && h.includes("Learning") && h.includes("Outcome"))) continue;
    for (const r of t.rows) {
      const o = rowObject(t.headers, r.cells);
      const id = plain(o["ID"]);
      if (isPlaceholder(id)) continue;
      if (!/^L-\d{3,}$/.test(id)) {
        skipped.push({ file, line: r.line, reason: `ID "${id}" is not L-###` });
        continue;
      }
      const tags = [...(o["Tags"] ?? "").matchAll(/`([^`]+)`/g)].map((m) => m[1].trim());
      const storeTag = tags.find((x) => x.startsWith("store:"))?.slice(6) ?? "all";
      const store = storeFrom(storeTag);
      const outcome = learningOutcome(o["Outcome"] ?? "");
      if (!store || !outcome) {
        skipped.push({ file, line: r.line, reason: `${id}: ${!store ? `unknown store tag "${storeTag}"` : `unknown outcome "${plain(o["Outcome"] ?? "")}"`}` });
        continue;
      }
      const row: LearningRow = {
        learning_id: id,
        learned_on: firstDate(o["Date"] ?? ""),
        store_id: store,
        stage: tags.find((x) => x.startsWith("stage:"))?.slice(6) ?? null,
        tags,
        outcome,
        learning: plain(o["Learning"] ?? ""),
        evidence: plain(o["Evidence"] ?? "") || null,
        applies_when: plain(o["Applies when"] ?? "") || null,
        source_file: file,
        row_hash: "",
      };
      row.row_hash = hashRow({ ...row, row_hash: undefined });
      rows.push(row);
    }
  }
  return { rows, skipped };
}

// ------------------------------------------------------------------ decisions
export type DecisionRow = {
  decision_id: string;
  decided_on: string | null;
  store_id: string;
  decision: string;
  why: string | null;
  alternatives: string | null;
  revisit_when: string | null;
  status: string;
  status_text: string | null;
  source_file: string;
  row_hash: string;
};

export function parseDecisions(md: string, file = "decisions/DECISIONS.md") {
  const rows: DecisionRow[] = [];
  const skipped: Skipped[] = [];
  for (const t of parseTables(md)) {
    const h = t.headers.map(plain);
    if (!(h.includes("ID") && h.includes("Decision") && h.includes("Status"))) continue;
    for (const r of t.rows) {
      const o = rowObject(t.headers, r.cells);
      const id = plain(o["ID"]);
      if (isPlaceholder(id)) continue;
      if (!/^D-\d{3,}$/.test(id)) {
        skipped.push({ file, line: r.line, reason: `ID "${id}" is not D-###` });
        continue;
      }
      const row: DecisionRow = {
        decision_id: id,
        decided_on: firstDate(o["Date"] ?? ""),
        store_id: "all", // decisions are portfolio-level; the text names the store where it matters
        decision: plain(o["Decision"] ?? ""),
        why: plain(o["Why"] ?? "") || null,
        alternatives: plain(o["Alternatives"] ?? "") || null,
        revisit_when: plain(o["Revisit when"] ?? "") || null,
        status: decisionStatus(o["Status"] ?? ""),
        status_text: plain(o["Status"] ?? "") || null,
        source_file: file,
        row_hash: "",
      };
      row.row_hash = hashRow({ ...row, row_hash: undefined });
      rows.push(row);
    }
  }
  return { rows, skipped };
}
