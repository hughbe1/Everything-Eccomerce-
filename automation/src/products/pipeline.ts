/** Runs the whole analysis for a sheet: economics, score, bundle checks, copy and feed readiness, rank. */
import type { EconomicsConfig, StoreConfig } from "../lib/config.ts"
import type { PriceBook } from "../lib/pricebook.ts"
import type { Candidate } from "./sheet.ts"
import { economicsFor, type Economics } from "./economics.ts"
import { scoreCandidate, compliancePoints, type Score } from "./score.ts"
import { bundleSavings, planKits, planVariants, type KitPlan, type Savings, type VariantPlan } from "./variants.ts"
import { loadCopy, type ProductCopy } from "./copy.ts"

export type Analysis = {
  candidate: Candidate
  store: StoreConfig
  economics: Economics
  score: Score
  variants: VariantPlan[]
  savings: Savings | null
  kits: KitPlan[]
  kit_errors: string[]
  copy: ProductCopy
  flags: string[]
  feed_gaps: string[]
  rank: number
}

const VERDICT_ORDER = { test: 0, "affiliate-or-park": 1, drop: 2, blocked: 3 } as const

export function analyse(
  cands: Candidate[],
  stores: Record<string, StoreConfig>,
  cfg: EconomicsConfig,
  books: Record<string, PriceBook>,
  opts: { loadCopy?: typeof loadCopy } = {},
): Analysis[] {
  const byId = new Map(cands.map((c) => [c.id, c]))
  const copyLoader = opts.loadCopy ?? loadCopy
  const prefixFor = (c: Candidate) => stores[c.store].sku_prefix
  const out: Analysis[] = cands.map((c) => {
    const store = stores[c.store]
    const book = books[c.store]
    const e = economicsFor(c, cfg, byId, { dice: store.dice_roll })
    const componentBlocks =
      c.type === "bundle"
        ? c.components.flatMap((comp) => {
            const part = byId.get(comp.ref)
            return part ? compliancePoints(part).blocks.map((b) => `component ${part.title}: ${b}`) : []
          })
        : []
    const score = scoreCandidate(c, e, componentBlocks)
    const variants = planVariants(c, store.sku_prefix)
    let savings: Savings | null = null
    let kits: KitPlan[] = []
    let kitErrors: string[] = []
    if (c.type === "bundle") {
      const live = new Map([...book.products].map(([h, p]) => [h, p.price]))
      savings = bundleSavings(c, byId, live)
      const k = planKits(c, byId, prefixFor)
      kits = k.kits
      kitErrors = k.errors
    }
    const copy = copyLoader(store, c.handle, c.title)
    const flags: string[] = []
    const [, typicalHigh] = cfg.typical_first_purchase_roas
    const roasMid = e.break_even_roas.mid
    if (e.missing.includes("FOB price")) flags.push("No FOB price: get a supplier quote")
    else {
      if (roasMid == null) flags.push("Loses money on every own-store order at mid quote")
      else if (roasMid > 3) flags.push(`Break-even ROAS ${roasMid} at mid quote: paid ads won't pay back on the first order (typical 1.0–${typicalHigh})`)
      else if (roasMid > typicalHigh) flags.push(`Break-even ROAS ${roasMid} > typical ${typicalHigh}: organic/creator first, paid only with repeat or AOV`)
      if (e.contribution.mid < cfg.min_contribution_after_dice_gbp) flags.push(`Contribution £${e.contribution.mid} after dice < £${cfg.min_contribution_after_dice_gbp}: add-on or bundle only`)
      if (store.marketplace_channels.length && e.tiktok_contribution.mid <= 0) flags.push("TikTok Shop: loses money after commission + creator cut")
    }
    if (score.needs_confirmation.length) flags.push(`Owner to confirm judged scores: ${score.needs_confirmation.join(", ")}`)
    for (const m of e.missing) if (m !== "FOB price") flags.push(`Default used: ${m}`)
    if (kitErrors.length) flags.push(...kitErrors.map((k) => `Kit: ${k}`))
    if (savings && !savings.claim_allowed) flags.push(`No savings claim yet: ${savings.reasons.join("; ")}`)
    const feed: string[] = []
    if (!c.images.length) feed.push("images (real sample photos)")
    if (variants.some((v) => !v.gtin)) feed.push("GTIN (optional with brand + SKU)")
    if (!copy.file && !c.description) feed.push("description (no content/products file)")
    if (copy.placeholders.length) feed.push(`copy placeholders ${copy.placeholders.join(", ")}`)
    if (!c.material) feed.push("material")
    return { candidate: c, store, economics: e, score, variants, savings, kits, kit_errors: kitErrors, copy, flags, feed_gaps: feed, rank: 0 }
  })
  out.sort(
    (a, b) =>
      VERDICT_ORDER[a.score.verdict] - VERDICT_ORDER[b.score.verdict] ||
      b.score.total - a.score.total ||
      (b.economics.contribution.mid || 0) - (a.economics.contribution.mid || 0),
  )
  out.forEach((a, i) => (a.rank = i + 1))
  return out
}
