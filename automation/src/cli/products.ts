/**
 * npm run products:check   validate the sheet
 * npm run products:score   score + unit economics → automation/reports/products-<date>.md
 * npm run products:push    dry run: what would be created in Medusa (approved rows only)
 * npm run products:push -- --apply    create them as DRAFT products
 * Options: --sheet <path> (default automation/data/candidates.csv), --store <id>, --live (Medusa prices for savings checks)
 */
import { mkdirSync, writeFileSync } from "node:fs"
import { relative, resolve } from "node:path"
import { loadDotEnv } from "../lib/env.ts"
import { parseArgs, today } from "../lib/args.ts"
import { loadEconomics, loadStores } from "../lib/config.ts"
import { fromAutomation, REPO_ROOT } from "../lib/paths.ts"
import { loadSeedPriceBook, type PriceBook } from "../lib/pricebook.ts"
import { MedusaAdmin } from "../lib/medusa.ts"
import { loadSheet, validateSheet } from "../products/sheet.ts"
import { analyse } from "../products/pipeline.ts"
import { renderReport, reportJson } from "../products/report.ts"
import { pushApproved } from "../products/push.ts"

loadDotEnv()
const { _, flags } = parseArgs(process.argv.slice(2))
const cmd = _[0] ?? "score"
const sheetPath = resolve(process.cwd(), typeof flags.sheet === "string" ? flags.sheet : fromAutomation("data/candidates.csv"))
const stores = loadStores()
const cfg = loadEconomics()

async function main() {
  let cands = loadSheet(sheetPath)
  const errors = validateSheet(cands, Object.keys(stores))
  if (errors.length) {
    console.error(`Sheet has ${errors.length} problem(s):\n- ${errors.join("\n- ")}`)
    process.exit(1)
  }
  if (cmd === "check") {
    console.log(`Sheet OK: ${cands.length} rows, ${cands.filter((c) => c.approved).length} approved.`)
    return
  }
  if (typeof flags.store === "string") {
    const keep = new Set(cands.filter((c) => c.store === flags.store).map((c) => c.id))
    cands = cands.filter((c) => keep.has(c.id) || cands.some((b) => keep.has(b.id) && b.components.some((x) => x.ref === c.id)))
  }
  const needMedusa = cmd === "push" || flags.live === true
  const medusa = needMedusa && process.env.MEDUSA_ADMIN_URL ? MedusaAdmin.fromEnv() : null
  if (cmd === "push" && flags.apply && !medusa) {
    console.error("--apply needs MEDUSA_ADMIN_URL and a secret key or admin login in automation/.env")
    process.exit(1)
  }
  const books: Record<string, PriceBook> = {}
  for (const id of new Set(cands.map((c) => c.store))) {
    books[id] = loadSeedPriceBook(stores[id])
    if (medusa && flags.live) {
      const sc = await medusa.salesChannelId(stores[id].sales_channel)
      if (sc) {
        books[id].products = await medusa.channelPrices(sc, stores[id].currency)
        books[id].source = "medusa-live"
      }
    }
  }
  const results = analyse(cands, stores, cfg, books)
  const date = typeof flags.date === "string" ? flags.date : today()
  const rel = relative(REPO_ROOT, sheetPath)

  if (cmd === "score") {
    mkdirSync(fromAutomation("reports"), { recursive: true })
    const md = fromAutomation(`reports/products-${date}.md`)
    writeFileSync(md, renderReport(results, cfg, books, date, rel))
    writeFileSync(fromAutomation(`reports/products-${date}.json`), JSON.stringify(reportJson(results), null, 2))
    console.log(`Ranked ${results.length} rows → ${relative(process.cwd(), md)}`)
    for (const a of results.slice(0, 5))
      console.log(`  ${a.rank}. ${a.candidate.title}: ${a.score.total}/100, ${a.score.verdict}, contribution £${a.economics.contribution.mid} (mid), BE ROAS ${a.economics.break_even_roas.mid ?? "loss"}`)
    return
  }

  if (cmd === "push") {
    const apply = flags.apply === true
    const outcomes = await pushApproved(results, medusa, { apply, log: console.log })
    if (!outcomes.length) console.log("No rows have approved=true. Set approved to true in the sheet for the products you want as drafts in Medusa.")
    for (const o of outcomes) console.log(`- ${o.action.toUpperCase()} ${o.title} [${o.skus.length} SKUs]: ${o.reason}`)
    mkdirSync(fromAutomation("reports"), { recursive: true })
    const plan = fromAutomation(`reports/push-${apply ? "applied" : "plan"}-${date}.json`)
    writeFileSync(plan, JSON.stringify(outcomes, null, 2))
    console.log(`${apply ? "Applied" : "Dry run (add -- --apply to create drafts)"}. Details: ${relative(process.cwd(), plan)}`)
    if (outcomes.some((o) => o.action === "error")) process.exitCode = 1
    return
  }
  console.error(`Unknown command "${cmd}". Use check, score or push.`)
  process.exit(1)
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
