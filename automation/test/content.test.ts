import { test } from "node:test"
import assert from "node:assert/strict"
import { mkdtempSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { tmpdir } from "node:os"
import { loadAngles, parseAngles } from "../src/content/sources.ts"
import { generateWeek } from "../src/content/engine.ts"
import { selectAngles, isoWeek, inWindow } from "../src/content/week.ts"
import { parseItem, writeItem } from "../src/content/queue.ts"
import { refineFields } from "../src/content/llm.ts"
import { seedBook, sleep } from "./helpers.ts"
import type { FetchLike } from "../src/lib/medusa.ts"

const angles = loadAngles(sleep.angles_file)

test("angle bank parser skips retired hooks", () => {
  const a = parseAngles('**A1 — "Markup" (price)**\n- H1 "One"\n- ~~H2 "Two"~~ Retired 2026-12-04\n- H3 "Three" (note)\n**A2 — "Gift"**\n- H1 "Gift hook"\n- Rules: never X; always Y')
  assert.deepEqual(a.map((x) => x.id), ["A1", "A2"])
  assert.deepEqual(a[0].hooks.filter((h) => !h.retired).map((h) => h.id), ["H1", "H3"])
  assert.deepEqual(a[1].rules, ["never X", "always Y"])
  assert.ok(angles.length >= 7, "reads stores/sleep/angles.md")
})

test("weeks and seasonal windows", () => {
  assert.equal(isoWeek(new Date("2026-12-07T12:00:00Z")).id, "2026-W50")
  assert.equal(isoWeek(new Date("2027-01-01T12:00:00Z")).id, "2026-W53")
  assert.ok(inWindow("01-10", "12-27", "01-31"))
  assert.ok(!inWindow("03-10", "12-27", "01-31"))
})

test("the dice angle is skipped until the promotion has dates", () => {
  const book = seedBook()
  const sel = selectAngles(sleep, new Date("2027-01-10T12:00:00Z"), angles, book)
  assert.ok(sel.skipped.some((s) => s.angle.startsWith("A7")))
  assert.equal(sel.picks[0].angle.id, "A5", "January leads with the sleep reset")
  book.dice_live = true
  assert.ok(selectAngles(sleep, new Date("2027-01-10T12:00:00Z"), angles, book).picks.some((p) => p.angle.id === "A7"))
})

test("January week: outcome-claim hooks from the bank get blocked, AI items are labelled, no prices in prompts", async () => {
  const book = seedBook()
  const { items } = await generateWeek({ store: sleep, book, angles, date: new Date("2027-01-12T12:00:00Z"), brief: "" })
  assert.ok(items.length > 0)
  for (const g of items) {
    if (g.item.presenter === "ai-presenter") assert.match(g.item.fields.on_screen, /AI-generated presenter/)
    assert.doesNotMatch(g.item.fields.higgsfield_prompt, /£/)
    if (g.item.channel === "tiktok-shop") assert.doesNotMatch(g.item.fields.caption, /1 in 6/)
  }
  const fixing = items.find((g) => /fixing my sleep/i.test(g.item.fields.hook))
  if (fixing) assert.equal(fixing.item.lint, "blocked")
  assert.ok(items.some((g) => g.item.lint !== "blocked"), "some items are usable")
})

test("queue files round-trip (owner edits survive)", async () => {
  const { items } = await generateWeek({ store: sleep, book: seedBook(), angles, date: new Date("2026-12-07T12:00:00Z"), brief: "" })
  const dir = mkdtempSync(join(tmpdir(), "queue-"))
  const g = items.find((x) => x.item.fields.higgsfield_prompt)!
  const file = writeItem(dir, g.item, g.findings)
  const back = parseItem(readFileSync(file, "utf8"))
  assert.deepEqual(back.fields, g.item.fields)
  assert.equal(back.status, "draft")
  assert.equal(back.id, g.item.id)
})

const fakeLlm = (reply: string): FetchLike => async () => ({ ok: true, status: 200, json: async () => ({ content: [{ type: "text", text: reply }] }), text: async () => reply })
const llm = { provider: "anthropic" as const, apiKey: "test", model: "test-model" }

test("LLM step is optional; a non-compliant rewrite is discarded", async () => {
  const date = new Date("2026-12-07T12:00:00Z")
  const bad = await generateWeek({ store: sleep, book: seedBook(), angles, date, brief: "", llm, fetchImpl: fakeLlm('{"hook":"Sleep better tonight","caption":"Ends tonight"}') })
  assert.ok(bad.items.every((g) => g.item.generated_by === "template"))
  assert.ok(bad.items.some((g) => g.llm_note?.includes("discarded")))
  const good = await generateWeek({ store: sleep, book: seedBook(), angles, date, brief: "", llm, fetchImpl: fakeLlm('{"hook":"Three numbers on a silk label","caption":"22 momme, grade 6A. £39."}') })
  assert.ok(good.items.some((g) => g.item.generated_by === "llm"))
  assert.equal(await refineFields(llm, { hook: "", script: "", on_screen: "", caption: "", higgsfield_prompt: "" }, "", fakeLlm("no json here")), null)
})
