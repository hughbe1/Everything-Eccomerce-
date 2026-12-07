/** ISO week ids and this week's angle selection. */
import type { StoreConfig } from "../lib/config.ts"
import type { PriceBook } from "../lib/pricebook.ts"
import type { Angle, Hook } from "./sources.ts"

export function isoWeek(date: Date): { year: number; week: number; id: string } {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
  const day = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - day)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return { year: d.getUTCFullYear(), week, id: `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}` }
}

const mmdd = (d: Date) => `${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`
export function inWindow(d: string, from: string, to: string): boolean {
  return from <= to ? d >= from && d <= to : d >= from || d <= to // window across New Year
}

export type Pick = { angle: Angle; why: string; hooks: Hook[] }
export type Selection = { picks: Pick[]; skipped: { angle: string; why: string }[] }

export function selectAngles(store: StoreConfig, date: Date, angles: Angle[], book: PriceBook): Selection {
  const cfg = store.content
  const byId = new Map(angles.map((a) => [a.id, a]))
  const today = mmdd(date)
  const wanted: { id: string; why: string }[] = []
  for (const s of cfg.seasonal) if (inWindow(today, s.from, s.to)) wanted.push({ id: s.angle, why: `seasonal: ${s.why}` })
  for (const id of cfg.evergreen) wanted.push({ id, why: "evergreen" })
  for (const id of cfg.fallback) wanted.push({ id, why: "fallback" })
  const picks: Pick[] = []
  const skipped: { angle: string; why: string }[] = []
  const seen = new Set<string>()
  const { week } = isoWeek(date)
  for (const w of wanted) {
    if (picks.length >= cfg.angles_per_week || seen.has(w.id)) continue
    seen.add(w.id)
    const angle = byId.get(w.id)
    if (!angle) {
      skipped.push({ angle: w.id, why: "not in the angle bank" })
      continue
    }
    if (/roll|dice/i.test(angle.name) && !book.dice_live) {
      skipped.push({ angle: `${angle.id} ${angle.name}`, why: "dice promotion has no start/end dates yet, so it can't be advertised (knowledge/10 §2b)" })
      continue
    }
    const live = angle.hooks.filter((h) => !h.retired)
    if (!live.length) {
      skipped.push({ angle: angle.id, why: "no active hooks" })
      continue
    }
    const n = Math.min(cfg.hooks_per_angle, live.length)
    const start = week % live.length // rotate weekly
    const hooks = Array.from({ length: n }, (_, i) => live[(start + i) % live.length])
    picks.push({ angle, why: w.why, hooks })
  }
  return { picks, skipped }
}
