import { test } from "node:test"
import assert from "node:assert/strict"
import { cfg, cand } from "./helpers.ts"
import { economicsFor } from "../src/products/economics.ts"
import { marginPoints, scoreCandidate } from "../src/products/score.ts"

const near = (a: number, b: number, tol = 0.03) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b}`)

test("single product matches A8's unit economics (heatless curler, research/inspiration/unit-economics.md)", () => {
  const c = cand({ id: "curler" })
  const e = economicsFor(c, cfg, new Map([[c.id, c]]), { dice: true })
  near(e.landed.low, 1.68)
  near(e.landed.mid, 4.23)
  near(e.landed.high, 6.77)
  near(e.contribution.mid, 12.61)
  near(e.break_even_roas.mid!, 1.98, 0.01)
  near(e.tiktok_contribution.mid, 11.02)
  assert.equal(e.max_cpa.mid, e.contribution.mid)
})

test("Silk Sleep Set matches A8 (landed 24.01, contribution 17.28, BE ROAS 3.42 at mid)", () => {
  const c = cand({ id: "set", price_gbp: "59", fob_usd_low: "17.90", fob_usd_high: "23.53", freight_gbp: "1.50", ship_gbp: "3.50" })
  const e = economicsFor(c, cfg, new Map([[c.id, c]]), { dice: true })
  near(e.landed.mid, 24.01)
  near(e.contribution.mid, 17.28)
  near(e.break_even_roas.mid!, 3.42, 0.02)
})

test("no dice on a store without the promotion; VAT registration removes import VAT and output VAT comes off revenue", () => {
  const c = cand({ id: "c" })
  const m = new Map([[c.id, c]])
  const noDice = economicsFor(c, cfg, m, { dice: false })
  assert.equal(noDice.dice, 0)
  const vat = economicsFor(c, { ...cfg, vat_registered: true }, m, { dice: false })
  near(vat.landed.mid, 4.23 / 1.2)
  near(vat.net_revenue, 25 / 1.2)
})

test("bundle landed cost = parts × qty + packaging", () => {
  const a = cand({ id: "a", fob_usd_low: "4", fob_usd_high: "4", freight_gbp: "0" })
  const b = cand({ id: "b", fob_usd_low: "2", fob_usd_high: "2", freight_gbp: "0" })
  const bundle = cand({ id: "kit", type: "bundle", price_gbp: "30", components: "a*2;b*1", fob_usd_low: "1", fob_usd_high: "1", freight_gbp: "0" })
  const m = new Map([a, b, bundle].map((c) => [c.id, c]))
  const e = economicsFor(bundle, cfg, m, { dice: true })
  const unit = (usd: number) => usd * 0.79 * 1.12 * 1.2
  near(e.landed.mid, unit(4) * 2 + unit(2) + unit(1), 0.01)
})

test("rubric: computed margin points, judged fields flagged, compliance blocks", () => {
  assert.equal(marginPoints(0.4), 0)
  assert.equal(marginPoints(0.55), 10)
  assert.equal(marginPoints(0.9), 20)
  const c = cand({ id: "curler" })
  const e = economicsFor(c, cfg, new Map([[c.id, c]]), { dice: true })
  const s = scoreCandidate(c, e)
  assert.equal(s.total, 90) // A8 scored the curler 90
  assert.equal(s.verdict, "test")
  assert.deepEqual(s.needs_confirmation, ["problem", "demo", "demand", "competition", "repeat"])
  assert.equal(s.lines.margin.how, "computed")
  const spray = cand({ id: "spray", flags: "cosmetic" })
  assert.equal(scoreCandidate(spray, economicsFor(spray, cfg, new Map([[spray.id, spray]]), { dice: true })).verdict, "blocked")
  const pill = cand({ id: "pill", flags: "ingestible" })
  assert.equal(scoreCandidate(pill, economicsFor(pill, cfg, new Map([[pill.id, pill]]), { dice: true })).verdict, "blocked")
  const confirmed = cand({ id: "ok", judged_confirmed: "yes" })
  assert.deepEqual(scoreCandidate(confirmed, economicsFor(confirmed, cfg, new Map([[confirmed.id, confirmed]]), { dice: true })).needs_confirmation, [])
})
