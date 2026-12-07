import { test } from "node:test"
import assert from "node:assert/strict"
import { parseCsv, parseMarkdownTable } from "../src/lib/csv.ts"
import { loadSheet, validateSheet } from "../src/products/sheet.ts"
import { bundleSavings, planKits, planVariants } from "../src/products/variants.ts"
import { fromAutomation } from "../src/lib/paths.ts"
import { cand, sleep, stores } from "./helpers.ts"

test("CSV: quotes, commas and newlines inside quotes", () => {
  const rows = parseCsv('a,b\n"x, y","line1\nline2 ""q"""\n')
  assert.deepEqual(rows, [{ a: "x, y", b: 'line1\nline2 "q"' }])
})

test("markdown table sheets work too", () => {
  const rows = parseMarkdownTable("intro\n\n| id | price_gbp |\n|---|---|\n| a | 25 |\n| b | 30 |\n")
  assert.deepEqual(rows, [{ id: "a", price_gbp: "25" }, { id: "b", price_gbp: "30" }])
})

test("the seeded sheet is valid and has A8's shortlist", () => {
  const cands = loadSheet(fromAutomation("data/candidates.csv"))
  assert.deepEqual(validateSheet(cands, Object.keys(stores)), [])
  for (const id of ["silk-heatless-curler-set", "contoured-eye-mask", "silk-bonnet", "overnight-hair-set"]) assert.ok(cands.some((c) => c.id === id), id)
  assert.ok(cands.every((c) => c.approved === false), "nothing is pre-approved on the owner's behalf")
})

test("validation catches unknown stores, bad bundles and bad numbers", () => {
  const errs = validateSheet(
    [cand({ id: "a", store: "nope" }), cand({ id: "b", type: "bundle", components: "missing*1" }), cand({ id: "c", price_gbp: "abc" })],
    Object.keys(stores),
  )
  assert.ok(errs.some((e) => e.includes('unknown store "nope"')))
  assert.ok(errs.some((e) => e.includes('component "missing"')))
  assert.ok(errs.some((e) => e.includes("price_gbp")))
})

test("SKUs follow the backend format (PREFIX-CODE-OPT1-OPT2)", () => {
  const set = cand({ id: "set", sku_code: "SET", options: "Colour=Champagne|Midnight|Mist|Oat;Pillow size=Standard|King" })
  const v = planVariants(set, "SLP")
  assert.equal(v.length, 8)
  assert.equal(v[0].sku, "SLP-SET-CHAM-STAN")
  assert.ok(v.some((x) => x.sku === "SLP-SET-OAT-KING"))
  assert.equal(planVariants(cand({ id: "one", options: "" }), "SLP")[0].sku, "SLP-XX")
})

test("bundle kits match parts by shared options (Champagne bundle → Champagne parts)", () => {
  const curl = cand({ id: "curl", sku_code: "CURL" })
  const scrn = cand({ id: "scrn", sku_code: "SCRN" })
  const pouch = cand({ id: "pouch", sku_code: "PCH", options: "" })
  const hair = cand({ id: "hair", type: "bundle", sku_code: "HAIR", components: "curl*1;scrn*2;pouch*1" })
  const byId = new Map([curl, scrn, pouch, hair].map((c) => [c.id, c]))
  const { kits, errors } = planKits(hair, byId, () => sleep.sku_prefix)
  assert.deepEqual(errors, [])
  assert.deepEqual(kits[0], { bundle_sku: "SLP-HAIR-CHAM", items: [{ sku: "SLP-CURL-CHAM", qty: 1 }, { sku: "SLP-SCRN-CHAM", qty: 2 }, { sku: "SLP-PCH", qty: 1 }] })
  const sized = cand({ id: "sized", sku_code: "CASE", options: "Colour=Champagne;Pillow size=Standard|King" })
  const bad = cand({ id: "bad", type: "bundle", sku_code: "BAD", options: "Colour=Champagne", components: "sized*2" })
  assert.match(planKits(bad, new Map([sized, bad].map((c) => [c.id, c])), () => "SLP").errors[0], /ambiguous/)
})

test("honest savings: only against our own live single prices", () => {
  const curl = cand({ id: "curl", handle: "curl", price_gbp: "25" })
  const scrn = cand({ id: "scrn", handle: "scrn", price_gbp: "15" })
  const set = cand({ id: "set", type: "bundle", price_gbp: "35", components: "curl*1;scrn*1" })
  const byId = new Map([curl, scrn, set].map((c) => [c.id, c]))
  const notLive = bundleSavings(set, byId, new Map([["scrn", 15]]))
  assert.equal(notLive.claim_allowed, false)
  assert.match(notLive.reasons.join(), /never charged/)
  const live = bundleSavings(set, byId, new Map([["curl", 25], ["scrn", 15]]))
  assert.equal(live.claim_allowed, true)
  assert.equal(live.singles_total, 40)
  assert.equal(live.saving, 5)
  assert.equal(live.wording, "£35: save £5 vs buying the items separately (£40)")
  const stale = bundleSavings(set, byId, new Map([["curl", 22], ["scrn", 15]]))
  assert.equal(stale.claim_allowed, false, "sheet price differs from the live price")
  const notSingly = cand({ id: "pouch", handle: "pouch", sold_singly: "no", price_gbp: "5" })
  const withPouch = cand({ id: "w", type: "bundle", price_gbp: "40", components: "curl*1;scrn*1;pouch*1" })
  assert.equal(bundleSavings(withPouch, new Map([curl, scrn, notSingly, withPouch].map((c) => [c.id, c])), new Map([["curl", 25], ["scrn", 15], ["pouch", 5]])).claim_allowed, false)
})
