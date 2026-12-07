/**
 * Unit economics per product or bundle, low / mid / high supplier quote.
 * Same formulas as research/inspiration/unit-economics.md §1 (A8, 2026-12-06):
 *   landed  = (FOB × FX + freight) × (1 + duty) × (1 + import VAT while not VAT-registered)
 *   own-store contribution = net revenue − landed − ship − (pct × P + fixed) − returns × P − dice
 *   break-even ROAS = P ÷ contribution after dice;  max CPA = contribution after dice
 *   TikTok Shop = net revenue − landed − ship − (commission + creator) × P − self-ship fee − returns × P (no dice, D-031)
 * Bundles: landed = Σ(component landed × qty) + packaging (the bundle row's own FOB columns).
 */
import type { EconomicsConfig } from "../lib/config.ts"
import type { Candidate } from "./sheet.ts"

export type Quote = "low" | "mid" | "high"
export const QUOTES: Quote[] = ["low", "mid", "high"]

export type Economics = {
  price: number
  net_revenue: number
  landed: Record<Quote, number>
  ship: number
  fees: number
  returns: number
  dice: number
  contribution_before_dice: Record<Quote, number>
  contribution: Record<Quote, number>
  margin_pct_mid: number
  break_even_roas: Record<Quote, number | null>
  max_cpa: Record<Quote, number>
  tiktok_contribution: Record<Quote, number>
  missing: string[]
}

const r2 = (n: number) => Math.round(n * 100) / 100
const fobAt = (lo: number | null, hi: number | null, q: Quote): number | null => {
  if (lo == null && hi == null) return null
  const l = lo ?? hi!
  const h = hi ?? lo!
  return q === "low" ? l : q === "high" ? h : (l + h) / 2
}

export function landedCost(c: Candidate, q: Quote, cfg: EconomicsConfig): number | null {
  const fob = fobAt(c.fob_usd_low, c.fob_usd_high, q)
  if (fob == null) return null
  const freight = c.freight_gbp ?? cfg.default_freight_gbp
  const duty = c.duty_rate ?? cfg.duty_rate
  const vat = cfg.vat_registered ? 0 : cfg.import_vat_rate
  return (fob * cfg.fx_gbp_per_usd + freight) * (1 + duty) * (1 + vat)
}

/** Landed cost of a single or a bundle (components resolved by id). */
export function landedFor(c: Candidate, q: Quote, cfg: EconomicsConfig, byId: Map<string, Candidate>): number | null {
  if (c.type !== "bundle") return landedCost(c, q, cfg)
  let total = landedCost(c, q, cfg) ?? 0 // packaging
  for (const comp of c.components) {
    const part = byId.get(comp.ref)
    const l = part ? landedCost(part, q, cfg) : null
    if (l == null) return null
    total += l * comp.qty
  }
  return total
}

export function economicsFor(
  c: Candidate,
  cfg: EconomicsConfig,
  byId: Map<string, Candidate>,
  opts: { dice: boolean },
): Economics {
  const P = c.price_gbp
  const net = cfg.vat_registered ? P / (1 + cfg.sales_vat_rate) : P
  const ship = c.ship_gbp ?? cfg.default_ship_gbp
  const fees = cfg.payment_pct * P + cfg.payment_fixed_gbp
  const returns = cfg.returns_pct * P
  const dice = opts.dice ? net * cfg.dice_probability : 0
  const missing: string[] = []
  if (c.ship_gbp == null) missing.push(`ship_gbp (used default £${cfg.default_ship_gbp.toFixed(2)})`)
  const landed = {} as Record<Quote, number>
  for (const q of QUOTES) {
    const l = landedFor(c, q, cfg, byId)
    if (l == null) {
      if (!missing.includes("FOB price")) missing.push("FOB price")
      landed[q] = NaN
    } else landed[q] = l
  }
  const before = {} as Record<Quote, number>
  const after = {} as Record<Quote, number>
  const roas = {} as Record<Quote, number | null>
  const tiktok = {} as Record<Quote, number>
  for (const q of QUOTES) {
    before[q] = r2(net - landed[q] - ship - fees - returns)
    after[q] = r2(before[q] - dice)
    roas[q] = after[q] > 0 ? r2(P / after[q]) : null
    tiktok[q] = r2(net - landed[q] - ship - (cfg.tiktok_commission_pct + cfg.tiktok_creator_pct) * P - cfg.tiktok_ship_fee_gbp - returns)
  }
  return {
    price: P,
    net_revenue: r2(net),
    landed: { low: r2(landed.low), mid: r2(landed.mid), high: r2(landed.high) },
    ship,
    fees: r2(fees),
    returns: r2(returns),
    dice: r2(dice),
    contribution_before_dice: before,
    contribution: after,
    margin_pct_mid: (net - landed.mid) / net,
    break_even_roas: roas,
    max_cpa: after,
    tiktok_contribution: tiktok,
    missing,
  }
}
