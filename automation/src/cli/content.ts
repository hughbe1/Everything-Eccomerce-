/**
 * npm run content:week                 brief + generate + lint for this week (default store: sleep)
 * npm run content:brief / content:generate
 * npm run content:lint                 re-check every draft in the queue (or --week 2026-W50)
 * npm run content:approve -- <id>      re-lints, then marks approved (refuses if anything blocks)
 * npm run content:posted -- <id> --url <link>
 * Options: --store <id>, --date YYYY-MM-DD, --live (Medusa prices), --force (regenerate existing drafts)
 */
import { mkdirSync, writeFileSync, existsSync } from "node:fs"
import { join, relative } from "node:path"
import { loadDotEnv } from "../lib/env.ts"
import { parseArgs, today } from "../lib/args.ts"
import { getStore, loadEconomics, loadStores, type StoreConfig } from "../lib/config.ts"
import { fromAutomation } from "../lib/paths.ts"
import { loadSeedPriceBook, type PriceBook } from "../lib/pricebook.ts"
import { MedusaAdmin } from "../lib/medusa.ts"
import { loadSheet, validateSheet } from "../products/sheet.ts"
import { analyse } from "../products/pipeline.ts"
import { loadAngles, loadFormats, loadLearnings } from "../content/sources.ts"
import { generateWeek, lintInputFor, lintStatus, renderBrief } from "../content/engine.ts"
import { blocking, lintItem } from "../content/lint.ts"
import { findItem, listItems, writeItem } from "../content/queue.ts"
import { isoWeek, selectAngles } from "../content/week.ts"
import { llmFromEnv } from "../content/llm.ts"

loadDotEnv()
const { _, flags } = parseArgs(process.argv.slice(2))
const cmd = _[0] ?? "week"
const QUEUE = fromAutomation("content-queue")
const date = new Date(`${typeof flags.date === "string" ? flags.date : today()}T12:00:00Z`)

async function priceBook(store: StoreConfig): Promise<{ book: PriceBook; top: { title: string; score: number; verdict: string; live: boolean }[] }> {
  const book = loadSeedPriceBook(store)
  const wantLive = flags.live === true || cmd === "approve"
  if (wantLive && process.env.MEDUSA_ADMIN_URL) {
    const m = MedusaAdmin.fromEnv()
    const sc = await m.salesChannelId(store.sales_channel)
    if (sc) {
      book.products = new Map([...(await m.channelPrices(sc, store.currency))].map(([h, p]) => [h, { ...book.products.get(h), ...p }]))
      book.source = "medusa-live"
    }
  } else if (cmd === "approve") console.warn("⚠️ No MEDUSA_ADMIN_URL: checking prices against the seed catalogue. Re-check against the live store before posting.")
  // bundle reference figures + product focus from the product sheet
  let top: { title: string; score: number; verdict: string; live: boolean }[] = []
  const sheet = fromAutomation("data/candidates.csv")
  if (existsSync(sheet)) {
    const stores = loadStores()
    const cands = loadSheet(sheet)
    if (!validateSheet(cands, Object.keys(stores)).length) {
      const results = analyse(cands, stores, loadEconomics(), { [store.id]: book, ...Object.fromEntries(Object.keys(stores).filter((s) => s !== store.id).map((s) => [s, loadSeedPriceBook(stores[s])])) })
      for (const r of results.filter((r) => r.candidate.store === store.id)) {
        if (r.savings?.claim_allowed && book.products.has(r.candidate.handle))
          book.bundle_refs.set(r.candidate.handle, { singles_total: r.savings.singles_total, saving: r.savings.saving })
      }
      top = results
        .filter((r) => r.candidate.store === store.id && r.score.verdict === "test")
        .slice(0, 5)
        .map((r) => ({ title: r.candidate.title, score: r.score.total, verdict: r.score.verdict, live: book.products.has(r.candidate.handle) }))
    }
  }
  return { book, top }
}

function queueStats(storeId: string) {
  const stats: Record<string, number> = {}
  for (const { item } of listItems(QUEUE)) if (item.store === storeId) stats[item.status] = (stats[item.status] ?? 0) + 1
  return stats
}

async function main() {
  const store = getStore(typeof flags.store === "string" ? flags.store : "sleep")
  const week = isoWeek(date).id

  if (cmd === "brief" || cmd === "generate" || cmd === "week") {
    const { book, top } = await priceBook(store)
    const angles = loadAngles(store.angles_file)
    const llm = llmFromEnv()
    const brief = renderBrief({
      store,
      book,
      date,
      selection: selectAngles(store, date, angles, book),
      learnings: loadLearnings(store.id),
      formats: loadFormats(),
      topProducts: top,
      queueStats: queueStats(store.id),
      llm: Boolean(llm),
    })
    const briefDir = join(QUEUE, "briefs")
    mkdirSync(briefDir, { recursive: true })
    const briefFile = join(briefDir, `${week}-${store.id}.md`)
    if (cmd !== "generate") {
      writeFileSync(briefFile, brief)
      console.log(`Brief → ${relative(process.cwd(), briefFile)}`)
    }
    if (cmd === "brief") return
    if (!angles.length) {
      console.log(`No angle bank for store "${store.id}" (angles_file in config/stores.json): nothing to generate.`)
      return
    }
    const { items } = await generateWeek({ store, book, angles, date, brief, llm })
    let written = 0
    for (const g of items) {
      const existing = findItem(QUEUE, g.item.id)
      if (existing && (existing.item.status !== "draft" || flags.force !== true)) continue
      writeItem(QUEUE, g.item, g.findings)
      written++
      if (g.llm_note) console.log(`  ${g.item.id}: ${g.llm_note}`)
    }
    const counts = items.reduce<Record<string, number>>((a, g) => ((a[g.item.lint] = (a[g.item.lint] ?? 0) + 1), a), {})
    console.log(`${items.length} items for ${week} (${written} written, ${items.length - written} kept as they were): ${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(", ")}`)
    console.log(`Review queue → ${relative(process.cwd(), join(QUEUE, week))}`)
    return
  }

  if (cmd === "lint") {
    const { book } = await priceBook(store)
    const wk = typeof flags.week === "string" ? flags.week : null
    let blocked = 0
    for (const { item } of listItems(QUEUE)) {
      if (item.store !== store.id || item.status !== "draft" || (wk && item.week !== wk)) continue
      const fs = lintItem(lintInputFor(item), book)
      item.lint = lintStatus(fs)
      writeItem(QUEUE, item, fs)
      if (item.lint === "blocked") blocked++
      console.log(`${item.lint === "blocked" ? "⛔" : item.lint === "warn" ? "⚠️ " : "✅"} ${item.id}${fs.length ? `: ${[...new Set(fs.map((f) => f.rule))].join(", ")}` : ""}`)
    }
    if (blocked) process.exitCode = 1
    return
  }

  if (cmd === "approve" || cmd === "posted") {
    const id = _[1]
    if (!id) throw new Error(`Usage: npm run content:${cmd} -- <item id>`)
    const found = findItem(QUEUE, id)
    if (!found) throw new Error(`No queue item "${id}"`)
    const item = found.item
    const { book } = await priceBook(getStore(item.store))
    const fs = lintItem(lintInputFor(item), book)
    item.lint = lintStatus(fs)
    if (cmd === "approve") {
      if (blocking(fs).length) {
        writeItem(QUEUE, item, fs)
        console.error(`Not approved: ${blocking(fs).length} blocking issue(s):\n- ${blocking(fs).map((f) => `${f.rule}: ${f.message}${f.excerpt ? ` ("${f.excerpt}")` : ""}`).join("\n- ")}`)
        process.exitCode = 1
        return
      }
      item.status = "approved"
      item.approved_at = today()
      writeItem(QUEUE, item, fs)
      console.log(`Approved ${id}${fs.length ? ` with ${fs.length} warning(s): check them by eye` : ""}.`)
      return
    }
    if (item.status !== "approved") throw new Error(`${id} is "${item.status}": approve it first`)
    if (blocking(fs).length) throw new Error(`${id} no longer passes the compliance check (prices or offers changed?). Re-approve after fixing.`)
    item.status = "posted"
    item.posted_at = today()
    if (typeof flags.url === "string") item.posted_url = flags.url
    writeItem(QUEUE, item, fs)
    console.log(`Marked ${id} as posted.`)
    return
  }
  throw new Error(`Unknown command "${cmd}". Use week, brief, generate, lint, approve or posted.`)
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
