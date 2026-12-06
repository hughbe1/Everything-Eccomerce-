// npm run import [-- --dry-run] [-- --research-ref origin/agent/research] [-- --repo-root ..]
// Loads experiments, learnings, decisions and A8's research tables into the analytics schema.
// Idempotent: a second run reports every row as unchanged.
import { parseArgs } from "node:util";
import { connect, REPO_ROOT } from "../db.ts";
import { runImport } from "./load.ts";

const { values } = parseArgs({
  options: {
    "dry-run": { type: "boolean", default: false },
    "research-ref": { type: "string", default: "origin/agent/research" },
    "repo-root": { type: "string", default: REPO_ROOT },
  },
});

const client = await connect();
try {
  const report = await runImport(
    client,
    { repoRoot: values["repo-root"]!, researchRef: values["research-ref"] || undefined },
    { dryRun: values["dry-run"] },
  );
  for (const c of report.counts) {
    console.log(`${c.table.padEnd(32)} inserted ${String(c.inserted).padStart(3)}  updated ${String(c.updated).padStart(3)}  unchanged ${String(c.unchanged).padStart(3)}`);
  }
  for (const n of report.notes) console.log(`note: ${n}`);
  if (report.skipped.length) {
    console.log(`\nSkipped (${report.skipped.length}): not loaded, fix the markdown or extend the parser`);
    for (const s of report.skipped) console.log(`  ${s.file}:${s.line}  ${s.reason}`);
  }
} finally {
  await client.end();
}
