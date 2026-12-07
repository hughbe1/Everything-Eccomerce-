/** Weekly brief + item generation + linting, wired together. */
import type { StoreConfig } from "../lib/config.ts"
import type { PriceBook } from "../lib/pricebook.ts"
import { loadCopy } from "../products/copy.ts"
import { blocking, lintItem, type Finding, type LintInput } from "./lint.ts"
import { buildFields, choosePresenter, sourcedFigures, type ContentItem, type ProductFacts } from "./templates.ts"
import { isoWeek, selectAngles, type Selection } from "./week.ts"
import type { Angle, LearningRow } from "./sources.ts"
import { refineFields, type LlmConfig } from "./llm.ts"
import type { FetchLike } from "../lib/medusa.ts"

export function lintInputFor(item: ContentItem): LintInput {
  return {
    channel: item.channel,
    presenter: item.presenter,
    ai_disclosed: item.ai_disclosed,
    product: item.product,
    sourced_figures: item.sourced_figures ?? [],
    claim_evidence: item.claim_evidence ?? null,
    fields: { ...item.fields },
    prompt_fields: ["higgsfield_prompt"],
  }
}

export function lintStatus(fs: Finding[]): ContentItem["lint"] {
  return blocking(fs).length ? "blocked" : fs.length ? "warn" : "pass"
}

export function productFacts(store: StoreConfig, book: PriceBook, handle: string | null): ProductFacts | null {
  if (!handle) return null
  const p = book.products.get(handle)
  if (!p) return null
  const copy = loadCopy(store, handle, p.title)
  const facts = copy.bullets.filter((b) => !/\{\{|dispatched|£/i.test(b)).slice(0, 3)
  return { handle, title: p.title, price: p.price, material: p.material ?? "", colour: p.colour ?? "", facts }
}

export type Generated = { item: ContentItem; findings: Finding[]; llm_note?: string }

export async function generateWeek(args: {
  store: StoreConfig
  book: PriceBook
  angles: Angle[]
  date: Date
  brief: string
  llm?: LlmConfig | null
  fetchImpl?: FetchLike
}): Promise<{ selection: Selection; items: Generated[] }> {
  const { store, book, angles, date } = args
  const selection = selectAngles(store, date, angles, book)
  const week = isoWeek(date).id
  const items: Generated[] = []
  const channels = store.content.channels.filter((c) => c !== "tiktok-shop" || store.marketplace_channels.length > 0)
  for (const pick of selection.picks) {
    const handle = pick.angle.id in store.content.angle_products ? store.content.angle_products[pick.angle.id] : null
    const product = productFacts(store, book, handle ?? null)
    for (const hook of pick.hooks) {
      for (const channel of channels) {
        if (channel === "tiktok-shop" && /roll|dice/i.test(pick.angle.name)) continue // D-031: no dice on TikTok Shop
        const presenter = choosePresenter(hook, channel)
        const item: ContentItem = {
          id: `${week}-${store.id}-${channel}-${pick.angle.id}-${hook.id}`.toLowerCase(),
          week,
          store: store.id,
          channel,
          angle: pick.angle.id,
          angle_name: pick.angle.name,
          hook_id: hook.id,
          product: product?.handle ?? null,
          presenter,
          ai_disclosed: presenter === "ai-presenter",
          sourced_figures: sourcedFigures(hook),
          claim_evidence: null,
          status: "draft",
          generated_by: "template",
          lint: "pass",
          created: date.toISOString().slice(0, 10),
          fields: buildFields({ store, book, angle: pick.angle, hook, channel, presenter, product }),
        }
        let findings = lintItem(lintInputFor(item), book)
        let note: string | undefined
        if (args.llm) {
          try {
            const better = await refineFields(args.llm, item.fields, args.brief, args.fetchImpl)
            if (better) {
              const candidate: ContentItem = { ...item, generated_by: "llm", fields: { ...item.fields, ...better } }
              const f2 = lintItem(lintInputFor(candidate), book)
              if (blocking(f2).length <= blocking(findings).length && !f2.some((f) => f.severity === "block" && !findings.some((o) => o.rule === f.rule))) {
                Object.assign(item, candidate)
                findings = f2
              } else note = `LLM rewrite discarded: it added ${blocking(f2).map((f) => f.rule).join(", ")}`
            } else note = "LLM reply wasn't usable JSON; template kept"
          } catch (e) {
            note = `LLM call failed (${(e as Error).message}); template kept`
          }
        }
        item.lint = lintStatus(findings)
        items.push({ item, findings, llm_note: note })
      }
    }
  }
  return { selection, items }
}

export function renderBrief(args: {
  store: StoreConfig
  book: PriceBook
  date: Date
  selection: Selection
  learnings: LearningRow[]
  formats: { format: string; ours: string }[]
  topProducts: { title: string; score: number; verdict: string; live: boolean }[]
  queueStats: Record<string, number>
  llm: boolean
}): string {
  const { store, book, date, selection } = args
  const wk = isoWeek(date).id
  const L: string[] = []
  L.push(`# Weekly content brief · ${store.name} · ${wk}`, "")
  L.push(`> Generated ${date.toISOString().slice(0, 10)} by \`npm run content:week\`. Inputs: ${store.angles_file ?? "no angle bank"}, learnings/LEARNINGS.md, research/inspiration (if present), ${book.source} prices. Writer: ${args.llm ? "LLM + templates (every rewrite re-linted)" : "templates (offline)"}.`, "")
  L.push("## Offer and price facts (the only numbers content may use)", "")
  for (const [h, p] of book.products) L.push(`- ${p.title} (${h}): £${p.price}`)
  if (book.delivery_fee != null) L.push(`- Delivery £${book.delivery_fee.toFixed(2)}, free from £${book.free_delivery_threshold}`)
  for (const o of book.offers) L.push(`- Offer ${o.code}: £${o.price} (${o.description.split(".")[0]})`)
  for (const [id, r] of book.bundle_refs) L.push(`- Bundle ${id}: single prices total £${r.singles_total}, saving £${r.saving} (the only "save £" figure allowed)`)
  L.push(`- Dice roll: ${book.dice_live ? `live ${book.dice_dates.starts_at} → ${book.dice_dates.ends_at}, own store only, always "1 in 6 chance"` : "NOT advertisable yet (no start/end dates in the terms). Leave it out of all content"}`, "")
  L.push("## This week's angles", "")
  for (const p of selection.picks) {
    L.push(`### ${p.angle.id} "${p.angle.name}" (${p.why})`)
    for (const h of p.hooks) L.push(`- ${h.id}: "${h.text}"${h.note ? ` (${h.note})` : ""}`)
    if (p.angle.rules.length) L.push(`- Rules: ${p.angle.rules.join("; ")}`)
    L.push("")
  }
  if (selection.skipped.length) {
    L.push("Skipped:")
    for (const s of selection.skipped) L.push(`- ${s.angle}: ${s.why}`)
    L.push("")
  }
  L.push("## Product focus", "")
  if (!args.topProducts.length) L.push("- No product report yet: run `npm run products:score`.")
  for (const t of args.topProducts) L.push(`- ${t.title}: ${t.score}/100, ${t.verdict}${t.live ? "" : " · **not on sale yet, so no content can push it** (product page and price must exist first)"}`)
  L.push("")
  L.push("## Rules from LEARNINGS (checked before writing)", "")
  if (!args.learnings.length) L.push("- none tagged for this store")
  for (const l of args.learnings) L.push(`- ${l.id} ${l.outcome}: ${l.learning}`)
  const wins = args.learnings.filter((l) => l.outcome.includes("✅") && l.tags.includes("stage:creative"))
  L.push("", wins.length ? `Proven creative wins to reuse: ${wins.map((w) => w.id).join(", ")}` : "No proven creative wins yet: every hook posted is a test. Log results with the weekly-review skill so next week's brief can rank hooks.", "")
  if (args.formats.length) {
    L.push("## Formats that sell in this category (A8 research; model the format, make it ourselves)", "")
    for (const f of args.formats) L.push(`- ${f.format} → ${f.ours}`)
    L.push("")
  }
  L.push("## Queue status", "")
  L.push(Object.entries(args.queueStats).map(([k, v]) => `${k}: ${v}`).join(" · ") || "empty", "")
  L.push("## Owner checklist (≤ 45 min)", "")
  L.push("1. Open this week's folder in `automation/content-queue/`. Skip any item marked ⛔ (or fix the text and re-run `npm run content:lint`).")
  L.push("2. Approve 5–7 items: `npm run content:approve -- <id>`. Approval re-checks compliance and prices.")
  L.push("3. Film the owner items; AI-presenter items wait until video is unparked (D-030).")
  L.push("4. After posting: `npm run content:posted -- <id> --url <link>`. Hook IDs go in the caption log for the weekly review.")
  L.push("")
  return L.join("\n")
}
