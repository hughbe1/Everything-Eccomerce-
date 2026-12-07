/**
 * Rubric: knowledge/01-product-research §2 (100 points).
 * Computed (deterministic): gross margin /20, fulfilment /10, compliance /10.
 * Judged (from the sheet, need owner confirmation): problem /15, demo /15, demand /15, competition /10, repeat /5.
 */
import type { Candidate, JudgedField } from "./sheet.ts"
import type { Economics } from "./economics.ts"

export const MAX: Record<JudgedField | "margin" | "fulfilment" | "compliance", number> = {
  problem: 15,
  demo: 15,
  margin: 20,
  demand: 15,
  competition: 10,
  fulfilment: 10,
  compliance: 10,
  repeat: 5,
}

/** Compliance flags (sheet `flags` column) → points and a hard block where we don't sell at all. Source: knowledge/10-legal-ops §2, §2c. */
export const COMPLIANCE_FLAGS: Record<string, { points: number; block?: string; why: string }> = {
  ingestible: { points: 0, block: "Supplements/ingestibles are not sold at launch (§2c)", why: "food/supplement rules" },
  supplement: { points: 0, block: "Supplements are not sold (§2c)", why: "supplement rules" },
  medical: { points: 0, block: "Medical devices: affiliate links only (§2c)", why: "MHRA medical device" },
  counterfeit: { points: 0, block: "No counterfeits, dupes or trademark use (§2)", why: "IP" },
  cosmetic: { points: 3, block: "UK cosmetics rules: needs a Responsible Person and a safety report, which we do not have (stores/sleep/products.md)", why: "UK cosmetics rules" },
  electrical: { points: 5, why: "UKCA marking, safety docs, warranty (§2c)" },
  "filled-bedding": { points: 5, why: "Fire-safety test evidence required (L-005)" },
  "claims-temptation": { points: 9, why: "Hair/skin/sleep claims must be managed (§2c)" },
}

export type ScoreLine = { points: number; max: number; how: "computed" | "rule" | "judged"; note?: string }
export type Score = {
  total: number
  lines: Record<keyof typeof MAX, ScoreLine>
  verdict: "test" | "affiliate-or-park" | "drop" | "blocked"
  blocks: string[]
  needs_confirmation: string[]
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))

export function marginPoints(marginPct: number): number {
  if (!Number.isFinite(marginPct)) return 0
  return Math.round(clamp(((marginPct - 0.4) / 0.3) * 20, 0, 20))
}

export function fulfilmentPoints(c: Candidate): { points: number; note: string } {
  let p = 10
  const why: string[] = []
  const w = c.weight_g ?? 0
  if (w > 2000) (p -= 4), why.push(">2 kg")
  else if (w > 1000) (p -= 2), why.push(">1 kg")
  else if (w > 500) (p -= 1), why.push(">500 g")
  if (c.sizes > 3) (p -= 3), why.push(`${c.sizes} sizes`)
  else if (c.sizes > 1) (p -= 1), why.push(`${c.sizes} sizes`)
  if (c.fragile) (p -= 3), why.push("fragile")
  if (c.flags.includes("bulky")) (p -= 2), why.push("bulky")
  if (c.weight_g == null) why.push("weight unknown, assumed light")
  return { points: clamp(p, 0, 10), note: why.join(", ") || "small, light, one size" }
}

export function compliancePoints(c: Candidate): { points: number; note: string; blocks: string[] } {
  let p = 10
  const notes: string[] = []
  const blocks: string[] = []
  for (const f of c.flags) {
    const rule = COMPLIANCE_FLAGS[f]
    if (!rule) continue
    p = Math.min(p, rule.points)
    notes.push(rule.why)
    if (rule.block) blocks.push(rule.block)
  }
  return { points: p, note: notes.join("; ") || "no flags", blocks }
}

export function scoreCandidate(c: Candidate, e: Economics, componentBlocks: string[] = []): Score {
  const ful = fulfilmentPoints(c)
  const comp = compliancePoints(c)
  const needs: string[] = []
  const judged = (f: JudgedField): ScoreLine => {
    const v = c.judged[f]
    if (v == null) {
      needs.push(`${f} (missing)`)
      return { points: 0, max: MAX[f], how: "judged", note: "missing: counted as 0" }
    }
    const points = clamp(v, 0, MAX[f])
    if (!c.judged_confirmed) needs.push(f)
    return { points, max: MAX[f], how: "judged", note: c.judged_confirmed ? "confirmed by owner" : "needs owner confirmation" }
  }
  const lines = {
    problem: judged("problem"),
    demo: judged("demo"),
    margin: {
      points: marginPoints(e.margin_pct_mid),
      max: 20,
      how: "computed",
      note: Number.isFinite(e.margin_pct_mid) ? `${Math.round(e.margin_pct_mid * 100)}% gross margin at mid quote` : "no FOB price",
    },
    demand: judged("demand"),
    competition: judged("competition"),
    fulfilment: { points: ful.points, max: 10, how: "rule", note: ful.note },
    compliance: { points: comp.points, max: 10, how: "rule", note: comp.note },
    repeat: judged("repeat"),
  } satisfies Record<keyof typeof MAX, ScoreLine>
  const total = Object.values(lines).reduce((s, l) => s + l.points, 0)
  const blocks = [...comp.blocks, ...componentBlocks]
  const verdict = blocks.length ? "blocked" : total >= 70 ? "test" : total >= 55 ? "affiliate-or-park" : "drop"
  return { total, lines, verdict, blocks, needs_confirmation: needs }
}
