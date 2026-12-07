/**
 * The candidate sheet: one row per product or bundle idea, from research or supplier quotes.
 * CSV (opens in Excel/Numbers/Google Sheets) or a markdown table with the same headers.
 * Column reference: automation/README.md §"The sheet".
 */
import { readFileSync } from "node:fs"
import { parseCsv, parseMarkdownTable } from "../lib/csv.ts"

export type ProductType = "single" | "bundle"
export type Component = { ref: string; qty: number }
export const JUDGED_FIELDS = ["problem", "demo", "demand", "competition", "repeat"] as const
export type JudgedField = (typeof JUDGED_FIELDS)[number]

export type Candidate = {
  row: number
  id: string
  store: string
  type: ProductType
  title: string
  handle: string
  in_catalogue: boolean
  sold_singly: boolean
  price_gbp: number
  fob_usd_low: number | null
  fob_usd_high: number | null
  freight_gbp: number | null
  duty_rate: number | null
  ship_gbp: number | null
  weight_g: number | null
  sizes: number
  fragile: boolean
  flags: string[]
  options: { title: string; values: string[] }[]
  components: Component[]
  sku_code: string
  material: string
  subtitle: string
  description: string
  gtin: Record<string, string>
  images: string[]
  judged: Partial<Record<JudgedField, number>>
  judged_confirmed: boolean
  evidence: string
  supplier: string
  source: string
  approved: boolean
  notes: string
}

const yes = (v: string | undefined) => /^(y|yes|true|1)$/i.test((v ?? "").trim())
const num = (v: string | undefined): number | null => {
  const t = (v ?? "").replace(/[£$,\s]/g, "")
  if (t === "") return null
  const n = Number(t)
  return Number.isFinite(n) ? n : NaN
}
const list = (v: string | undefined, sep: RegExp) =>
  (v ?? "")
    .split(sep)
    .map((s) => s.trim())
    .filter(Boolean)

/** "Colour=Champagne|Midnight;Pillow size=Standard|King" */
export function parseOptions(v: string): { title: string; values: string[] }[] {
  return list(v, /;/).map((part) => {
    const [title, values = ""] = part.split("=")
    return { title: title.trim(), values: list(values, /\|/) }
  })
}

/** "silk-heatless-curler-set*1;silk-scrunchies*2" */
export function parseComponents(v: string): Component[] {
  return list(v, /;/).map((part) => {
    const [ref, qty = "1"] = part.split("*")
    return { ref: ref.trim(), qty: Number(qty) }
  })
}

/** "SLP-CURL-CHAM=5012345678900|SLP-CURL-MIDN=..." */
const parseGtins = (v: string) =>
  Object.fromEntries(
    list(v, /\|/).map((p) => {
      const [sku, code = ""] = p.split("=")
      return [sku.trim(), code.trim()]
    }),
  )

export function rowToCandidate(r: Record<string, string>, row: number): Candidate {
  const judged: Partial<Record<JudgedField, number>> = {}
  for (const f of JUDGED_FIELDS) {
    const n = num(r[f])
    if (n != null) judged[f] = n
  }
  return {
    row,
    id: r.id ?? "",
    store: r.store ?? "",
    type: (r.type || "single").toLowerCase() as ProductType,
    title: r.title ?? "",
    handle: r.handle || r.id || "",
    in_catalogue: yes(r.in_catalogue),
    sold_singly: r.sold_singly === undefined || r.sold_singly === "" ? r.type !== "bundle" : yes(r.sold_singly),
    price_gbp: num(r.price_gbp) ?? NaN,
    fob_usd_low: num(r.fob_usd_low),
    fob_usd_high: num(r.fob_usd_high),
    freight_gbp: num(r.freight_gbp),
    duty_rate: num(r.duty_rate),
    ship_gbp: num(r.ship_gbp),
    weight_g: num(r.weight_g),
    sizes: num(r.sizes) ?? 1,
    fragile: yes(r.fragile),
    flags: list(r.flags, /[;|,]/).map((f) => f.toLowerCase()),
    options: parseOptions(r.options ?? ""),
    components: parseComponents(r.components ?? ""),
    sku_code: (r.sku_code ?? "").toUpperCase(),
    material: r.material ?? "",
    subtitle: r.subtitle ?? "",
    description: r.description ?? "",
    gtin: parseGtins(r.gtin ?? ""),
    images: list(r.images, /\|/),
    judged,
    judged_confirmed: yes(r.judged_confirmed),
    evidence: r.evidence ?? "",
    supplier: r.supplier ?? "",
    source: r.source ?? "",
    approved: (r.approved ?? "").trim().toLowerCase() === "true",
    notes: r.notes ?? "",
  }
}

export function loadSheet(path: string): Candidate[] {
  const text = readFileSync(path, "utf8")
  const rows = /\.md$/i.test(path) ? parseMarkdownTable(text) : parseCsv(text)
  return rows.map((r, i) => rowToCandidate(r, i + 2))
}

/** Problems that stop a row from being scored or pushed. */
export function validateSheet(cands: Candidate[], knownStores: string[]): string[] {
  const errs: string[] = []
  const ids = new Set<string>()
  const byId = new Map(cands.map((c) => [c.id, c]))
  for (const c of cands) {
    const at = `row ${c.row} (${c.id || "no id"})`
    if (!c.id) errs.push(`${at}: id is empty`)
    if (ids.has(c.id)) errs.push(`${at}: duplicate id`)
    ids.add(c.id)
    if (!knownStores.includes(c.store)) errs.push(`${at}: unknown store "${c.store}" (add it to config/stores.json)`)
    if (c.type !== "single" && c.type !== "bundle") errs.push(`${at}: type must be single or bundle`)
    if (!c.title) errs.push(`${at}: title is empty`)
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.handle)) errs.push(`${at}: handle must be lowercase-with-dashes`)
    if (!(c.price_gbp > 0)) errs.push(`${at}: price_gbp must be a positive number`)
    for (const k of ["fob_usd_low", "fob_usd_high", "freight_gbp", "duty_rate", "ship_gbp", "weight_g"] as const)
      if (Number.isNaN(c[k])) errs.push(`${at}: ${k} is not a number`)
    if (c.fob_usd_low != null && c.fob_usd_high != null && c.fob_usd_low > c.fob_usd_high)
      errs.push(`${at}: fob_usd_low is above fob_usd_high`)
    if (!/^[A-Z0-9]{2,6}$/.test(c.sku_code)) errs.push(`${at}: sku_code must be 2-6 letters/digits (e.g. CURL)`)
    for (const o of c.options) if (!o.title || !o.values.length) errs.push(`${at}: option "${o.title}" has no values`)
    if (!/^(true|false|)$/i.test(String(c.approved))) errs.push(`${at}: approved must be true or false`)
    if (c.type === "bundle") {
      if (!c.components.length) errs.push(`${at}: a bundle needs components (id*qty;id*qty)`)
      for (const comp of c.components) {
        const target = byId.get(comp.ref)
        if (!target) errs.push(`${at}: component "${comp.ref}" is not a row in the sheet`)
        else if (target.type === "bundle") errs.push(`${at}: component "${comp.ref}" is itself a bundle`)
        else if (target.store !== c.store) errs.push(`${at}: component "${comp.ref}" belongs to another store`)
        if (!(Number.isInteger(comp.qty) && comp.qty > 0)) errs.push(`${at}: component "${comp.ref}" qty must be a whole number`)
      }
    } else if (c.components.length) errs.push(`${at}: only bundles have components`)
  }
  return errs
}
