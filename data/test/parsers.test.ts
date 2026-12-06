// Parser tests: no database needed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseNumber, parseRange, parseTables, splitRow, slug } from "../src/importer/markdown.ts";
import { mergeExperiments, parseDecisions, parseExperimentFile, parseLearnings, parseRegistry } from "../src/importer/ledgers.ts";
import { parseCompetitors, parseTikTokShop, parseUnitEconomics } from "../src/importer/research.ts";
import { fixture } from "./helpers.ts";

test("splitRow keeps escaped pipes and pipes inside code", () => {
  assert.deepEqual(splitRow("| a | b \\| c | `x|y` |"), ["a", "b | c", "`x|y`"]);
});

test("numbers and ranges", () => {
  assert.equal(parseNumber("161.0K sold"), 161000);
  assert.equal(parseNumber("$5.22M"), 5220000);
  assert.equal(parseNumber("9,015"), 9015);
  assert.deepEqual(parseRange("£24.1–30.1 (41–51%)"), [24.1, 30.1]);
  assert.deepEqual(parseRange("**£14.3–20.3**"), [14.3, 20.3]);
  assert.deepEqual(parseRange("£59"), [59, 59]);
  assert.equal(slug("Velvet/satin heatless curl kit (3-pack)"), "velvet_satin_heatless_curl_kit_3_pack");
});

test("registry: placeholder row ignored, real rows parsed, bad rows listed", () => {
  const md = `| ID | Name | Store | Stage | ICE | Status | Start | End | Result (1 line) | Learning ID |
|---|---|---|---|---|---|---|---|---|---|
| — | — | — | — | — | — | — | — | — | — |
| EXP-001 | Dice hook vs spec hook | sleep | creative | 56 | ✅ Win | 2027-01-10 | 2027-01-17 | Dice hook CTR 1.4% vs 1.0% | L-010 |
| EXP-002 | Pair first | Sleep | store | 30 | ▶️ Running | 2027-01-20 | — | — | — |
| EXP-003 | Bad store | moon | store | 1 | 🟦 Planned | — | — | — | — |
| X-1 | Wrong id | sleep | store | 1 | 🟦 Planned | — | — | — | — |`;
  const r = parseRegistry(md);
  assert.equal(r.rows.length, 2);
  assert.deepEqual(r.rows.map((x) => [x.exp_id, x.store_id, x.status, x.learning_id]), [
    ["EXP-001", "sleep", "win", "L-010"],
    ["EXP-002", "sleep", "running", null],
  ]);
  assert.equal(r.skipped.length, 2);
});

test("experiment file: template choices ignored, results parsed as conversions / units", () => {
  const md = `# EXP-001: Dice hook vs spec hook
| Field | Value |
|---|---|
| Store | sleep |
| Funnel stage | creative |
| Channel | Meta |
| Status | ✅ Win |
| Start → stop date | 2027-01-10 → 2027-01-17 |
| ICE score | 8 × 7 × 10 ÷ 10 = 56 |

## Results
| Variant | Spend/visitors | Primary metric | Secondary | Confidence |
|---|---|---|---|---|
| A (control) | £150 / 21,400 impressions | 214 / 21,400 | CPC £0.70 | — |
| B | £150 / 20,900 impressions | 292 / 20,900 | CPC £0.51 | 99% |
| C | £20 | 1.2% CTR | | |`;
  const f = parseExperimentFile(md, "experiments/EXP-001-dice-hook.md");
  assert.equal(f.fields?.channel, "Meta");
  assert.equal(f.fields?.ice, 56);
  assert.equal(f.fields?.started_on, "2027-01-10");
  assert.deepEqual(f.variants.map((v) => [v.variant, v.is_control, v.conversions, v.units, v.spend_gbp]), [
    ["A", true, 214, 21400, 150],
    ["B", false, 292, 20900, 150],
  ]);
  assert.equal(f.skipped.length, 1);
  const template = parseExperimentFile(fixture("../../../experiments/_TEMPLATE.md").replace("EXP-###", "EXP-999"), "t.md");
  assert.equal(template.fields?.store_id, undefined, "template choices must not become values");
  const merged = mergeExperiments(parseRegistry(`| ID | Name | Store | Stage | ICE | Status | Start | End | Result | Learning ID |
|---|---|---|---|---|---|---|---|---|---|
| EXP-001 | Dice | sleep | creative | — | ✅ Win | — | — | — | — |`).rows, [f]);
  assert.equal(merged[0].channel, "Meta");
  assert.equal(merged[0].ice, 56);
  assert.match(merged[0].row_hash, /^[0-9a-f]{64}$/);
});

test("learnings and decisions from the real ledgers", () => {
  const l = parseLearnings(fixture("../../../learnings/LEARNINGS.md"));
  assert.ok(l.rows.length >= 9);
  assert.equal(l.skipped.length, 0);
  const l6 = l.rows.find((r) => r.learning_id === "L-006")!;
  assert.equal(l6.store_id, "sleep");
  assert.equal(l6.stage, "product");
  assert.equal(l6.outcome, "directional");
  const d = parseDecisions(fixture("../../../decisions/DECISIONS.md"));
  assert.ok(d.rows.length >= 32);
  assert.equal(d.rows.find((r) => r.decision_id === "D-001")!.status, "reversed");
  assert.equal(d.rows.find((r) => r.decision_id === "D-014")!.status, "accepted");
  assert.equal(d.rows.find((r) => r.decision_id === "D-021")!.status, "proposed");
});

test("A8 research: competitors, TikTok Shop and unit economics", () => {
  const c = parseCompetitors(fixture("research/competitors.md"));
  const quince = c.competitors.find((x) => x.competitor_id === "quince")!;
  assert.equal(quince.review_rating, 4.8);
  assert.equal(quince.review_count, 9015);
  assert.equal(quince.url, "https://quince.com/uk");
  assert.deepEqual([quince.score_reviews, quince.score_marketing, quince.score_store], [5, 4, 5]);
  const drowsy = c.signals.filter((s) => s.competitor_id === "drowsy_sleep_co");
  assert.equal(drowsy.find((s) => s.signal === "active_ads")?.value_num, 1286);
  assert.equal(drowsy.find((s) => s.signal === "ad_age_days")?.value_num, 1201);
  assert.equal(drowsy.find((s) => s.signal === "price_gbp")?.value_num, 53, "first shelf price, not the 'reg' price");
  assert.ok(c.skipped.some((s) => /Top 5/.test(s.reason)), "qualitative tables are listed as skipped");

  const t = parseTikTokShop(fixture("research/tiktok-shop.md"));
  const blissy = t.benchmarks.filter((b) => b.segment === "us_tiktok_shop_mulberry_silk_pillowcase");
  assert.deepEqual(blissy.map((b) => b.value), [176500, 175300, 161000]);
  assert.ok(blissy.every((b) => b.is_vendor_reported && b.confidence === "low"));
  assert.equal(t.benchmarks.find((b) => b.metric === "tiktok_shop_commission")?.value, 0.09);
  assert.ok(t.skipped.some((s) => /Bluetooth/.test(s.reason)));
  assert.equal(new Set(t.benchmarks.map((b) => b.natural_key)).size, t.benchmarks.length, "natural keys are unique");

  const u = parseUnitEconomics(fixture("research/suppliers.md"));
  const set = u.rows.filter((r) => r.product === "Silk Sleep Set" && r.channel === "web");
  assert.deepEqual(set.map((r) => [r.scenario, r.landed_cost_gbp, r.contribution_gbp, r.dice_cost_gbp]), [
    ["low", 21, 20.3, 9.8],
    ["high", 27, 14.3, 9.8],
  ]);
  assert.ok(u.rows.filter((r) => r.channel === "tiktok_shop").every((r) => r.dice_cost_gbp === 0), "no dice on TikTok Shop (D-031)");
});

test("tables are found under their headings", () => {
  const t = parseTables("# A\n| x | y |\n|---|---|\n| 1 | 2 |\n\n## B\n| p |\n|:--|\n| q |\n");
  assert.deepEqual(t.map((x) => [x.heading, x.rows.length]), [["A", 1], ["B", 1]]);
});
