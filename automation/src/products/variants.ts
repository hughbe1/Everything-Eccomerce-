/**
 * Variants, SKUs, kits and honest bundle savings.
 * SKU format matches the backend (store/backend/src/lib/catalog.ts): PREFIX-CODE-OPT1-OPT2,
 * each option value = first 4 letters/digits, upper case (Champagne → CHAM). SKUs never change after launch.
 */
import type { Candidate } from "./sheet.ts"

export type VariantPlan = { title: string; sku: string; options: Record<string, string>; gtin: string | null }

export const skuPart = (value: string) => value.replace(/[^A-Za-z0-9]/g, "").slice(0, 4).toUpperCase()

export function planVariants(c: Candidate, skuPrefix: string): VariantPlan[] {
  const base = `${skuPrefix}-${c.sku_code}`
  if (!c.options.length) return [{ title: "Default", sku: base, options: {}, gtin: c.gtin[base] ?? null }]
  let combos: Record<string, string>[] = [{}]
  for (const o of c.options) combos = combos.flatMap((combo) => o.values.map((v) => ({ ...combo, [o.title]: v })))
  return combos.map((options) => {
    const values = c.options.map((o) => options[o.title])
    const sku = [base, ...values.map(skuPart)].join("-")
    return { title: values.join(" / "), sku, options, gtin: c.gtin[sku] ?? null }
  })
}

/**
 * For one bundle variant, the component variant it uses: the one whose shared options match
 * (a Champagne bundle takes the Champagne curler), or the component's only variant.
 */
export function matchComponentVariant(bundleOptions: Record<string, string>, component: VariantPlan[]): VariantPlan | string {
  if (component.length === 1) return component[0]
  const matches = component.filter((v) =>
    Object.entries(v.options).every(([k, val]) => !(k in bundleOptions) || bundleOptions[k] === val),
  )
  if (matches.length === 1) return matches[0]
  return matches.length
    ? `ambiguous: ${matches.length} component variants match ${JSON.stringify(bundleOptions)}; add the missing option to the bundle`
    : `no component variant matches ${JSON.stringify(bundleOptions)}`
}

export type KitPlan = { bundle_sku: string; items: { sku: string; qty: number }[] }

export function planKits(bundle: Candidate, byId: Map<string, Candidate>, skuPrefixFor: (c: Candidate) => string): { kits: KitPlan[]; errors: string[] } {
  const errors: string[] = []
  const kits: KitPlan[] = []
  for (const v of planVariants(bundle, skuPrefixFor(bundle))) {
    const items: { sku: string; qty: number }[] = []
    for (const comp of bundle.components) {
      const part = byId.get(comp.ref)
      if (!part) {
        errors.push(`${v.sku}: component ${comp.ref} not found`)
        continue
      }
      const m = matchComponentVariant(v.options, planVariants(part, skuPrefixFor(part)))
      if (typeof m === "string") errors.push(`${v.sku} → ${comp.ref}: ${m}`)
      else items.push({ sku: m.sku, qty: comp.qty })
    }
    kits.push({ bundle_sku: v.sku, items })
  }
  return { kits, errors }
}

export type Savings = {
  singles_total: number
  saving: number
  saving_pct: number
  claim_allowed: boolean
  reasons: string[]
  /** The only wording the content linter accepts for this bundle. */
  wording: string | null
}

/**
 * Honest savings: compared only with OUR OWN single prices, and only when every component is sold
 * on its own at that price (CTSI pricing guidance; DMCC Act). No "worth £X", no RRP, no invented values.
 * `livePrices` = prices actually on sale (Medusa / seed catalogue). Sheet-only prices don't count.
 */
export function bundleSavings(bundle: Candidate, byId: Map<string, Candidate>, livePrices: Map<string, number>): Savings {
  const reasons: string[] = []
  let total = 0
  for (const comp of bundle.components) {
    const part = byId.get(comp.ref)
    if (!part) {
      reasons.push(`${comp.ref}: not in sheet`)
      continue
    }
    total += part.price_gbp * comp.qty
    if (!part.sold_singly) reasons.push(`${part.title} is not sold on its own`)
    const live = livePrices.get(part.handle)
    if (live == null) reasons.push(`${part.title} is not on sale yet (no live price): a saving vs a price we never charged is not allowed`)
    else if (live !== part.price_gbp) reasons.push(`${part.title}: sheet £${part.price_gbp} ≠ live £${live}`)
  }
  const saving = Math.round((total - bundle.price_gbp) * 100) / 100
  if (saving <= 0) reasons.push("no saving vs the single prices")
  const allowed = reasons.length === 0
  return {
    singles_total: total,
    saving,
    saving_pct: total > 0 ? saving / total : 0,
    claim_allowed: allowed,
    reasons,
    wording: allowed ? `£${fmt(bundle.price_gbp)}: save £${fmt(saving)} vs buying the items separately (£${fmt(total)})` : null,
  }
}

export const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2))
