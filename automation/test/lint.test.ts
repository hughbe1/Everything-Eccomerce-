import { test } from "node:test"
import assert from "node:assert/strict"
import { lintItem, type LintInput } from "../src/content/lint.ts"
import { seedBook } from "./helpers.ts"

const book = () => {
  const b = seedBook()
  b.bundle_refs.set("silk-pillowcase-pair", { singles_total: 78, saving: 9 })
  return b
}
const base = (fields: Record<string, string>, over: Partial<LintInput> = {}): LintInput => ({
  channel: "tiktok",
  presenter: "owner",
  ai_disclosed: false,
  product: "silk-sleep-set",
  sourced_figures: [],
  claim_evidence: null,
  fields,
  prompt_fields: ["higgsfield_prompt"],
  ...over,
})
const rules = (fields: Record<string, string>, over: Partial<LintInput> = {}, b = book()) =>
  lintItem(base(fields, over), b).filter((f) => f.severity === "block").map((f) => f.rule)

test("clean spec copy passes", () => {
  assert.deepEqual(rules({ caption: "22 momme, grade 6A mulberry silk. £59, free UK delivery. Free delivery from £35." }), [])
})

test("blocks sleep, skin, hair and health outcome claims", () => {
  for (const t of ["Give them better sleep", "Fixing my sleep in 30 days", "Fall asleep faster", "Kind to your skin", "Less frizz by morning", "No more hair breakage", "Anti-ageing silk", "Eases anxiety", "Boosts your recovery"])
    assert.ok(rules({ hook: t }).some((r) => r.startsWith("health-")), t)
  assert.deepEqual(rules({ hook: "Treat yourself to a silk set" }), [])
})

test("blocks was / strike-through / RRP / % off prices", () => {
  for (const t of ["Was £89, now £59", "~~£89~~ £59", "RRP £120", "<s>£80</s>", "30% off this week"])
    assert.ok(rules({ caption: t }).some((r) => ["was-price", "percent-off"].includes(r)), t)
})

test("blocks invented 'worth £X' and savings; allows the Pair's real maths", () => {
  assert.ok(rules({ caption: "A gift worth £150" }).includes("invented-reference-price"))
  assert.ok(rules({ caption: "Usually £49 in shops" }).includes("invented-reference-price"))
  assert.ok(rules({ caption: "Save £20 on the pair" }).includes("invented-saving"))
  assert.deepEqual(rules({ caption: "Pillowcase Pair £69: save £9 vs two singles at £39 (£78)" }, { product: "silk-pillowcase-pair" }), [])
})

test("blocks countdowns and scarcity", () => {
  for (const t of ["Ends tonight!", "Only 3 hours left", "Last chance", "Hurry"]) assert.ok(rules({ caption: t }).includes("countdown"), t)
  for (const t of ["Only 5 left", "Selling fast", "Low stock", "While stocks last"]) assert.ok(rules({ caption: t }).includes("scarcity"), t)
})

test('"#1", "best-selling", "most chosen" need data; with evidence they become a warning', () => {
  for (const t of ["The #1 silk set", "Our best-selling set", "Most chosen", "The best pillowcase"])
    assert.ok(rules({ caption: t }).includes("superlative-without-data"), t)
  const withData = lintItem(base({ caption: "Most chosen" }, { claim_evidence: "reports/orders-2027-02.csv" }), book())
  assert.equal(withData.find((f) => f.rule === "superlative-without-data")?.severity, "warn")
})

test("AI presenters can't speak as customers and must be labelled", () => {
  const ai = { presenter: "ai-presenter" as const, ai_disclosed: true }
  for (const t of ["I bought this and love it", "I've been using it for a month", "My hair looks better", "It changed my mornings"])
    assert.ok(rules({ script: t }, ai).includes("ai-presenter-as-customer"), t)
  assert.deepEqual(rules({ script: "I weighed our silk on a scale." }), [], "the owner can speak first-person")
  assert.ok(rules({ script: "Here's what 6A means." }, { presenter: "ai-presenter", ai_disclosed: false }).includes("ai-disclosure"))
})

test("dice promotion: odds always, never on TikTok Shop, never before dates are set", () => {
  assert.ok(rules({ caption: "1 in 6 chance your order's free" }).includes("dice-not-scheduled"))
  const live = book()
  live.dice_live = true
  assert.deepEqual(rules({ caption: "Every order has a 1 in 6 chance of being free" }, {}, live), [])
  assert.ok(rules({ caption: "Roll a 6 and your order's free" }, {}, live).includes("dice-without-odds"))
  assert.ok(rules({ caption: "1 in 6 chance your order's free" }, { channel: "tiktok-shop" }, live).includes("dice-on-marketplace"))
  assert.ok(rules({ caption: "Win free silk" }, {}, live).includes("dice-free-silk"))
})

test("prices and offers must match the store", () => {
  assert.ok(rules({ caption: "The set is £49" }).includes("price-mismatch"))
  assert.ok(rules({ caption: "Free UK delivery over £50" }).includes("delivery-threshold-mismatch"))
  assert.deepEqual(rules({ caption: "Add a second pillowcase for £29" }), [])
  assert.ok(rules({ caption: "£25" }, { product: "silk-heatless-curler-set" }).includes("product-not-live"))
  const sourced = lintItem(base({ hook: "Department-store silk sets often cost £89–£149" }, { sourced_figures: ["£89–£149: optimization/ROUNDS.md S5"] }), book())
  assert.ok(sourced.every((f) => f.severity === "warn"))
})

test("video prompts carry no prices or offers; placeholders block published text only", () => {
  assert.ok(rules({ higgsfield_prompt: "Presenter says the price is £59" }).includes("price-in-video-prompt"))
  assert.ok(rules({ caption: "Order by [cut-off date]" }).includes("unfilled-placeholder"))
  assert.deepEqual(rules({ higgsfield_prompt: "Front face shows {{LABEL_TEXT}}" }), [])
})

test("gifted creators need #ad", () => {
  assert.ok(rules({ caption: "Unboxing my set" }, { presenter: "creator-gifted" }).includes("gifted-without-ad-label"))
  assert.deepEqual(rules({ caption: "Unboxing the set #ad" }, { presenter: "creator-gifted" }), [])
})
