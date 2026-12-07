/** Read-only inputs for the content engine: the store's angle bank, LEARNINGS rows, research formats. */
import { existsSync, readFileSync } from "node:fs"
import { fromRepo } from "../lib/paths.ts"

export type Hook = { id: string; text: string; note: string; retired: boolean }
export type Angle = { id: string; name: string; summary: string; hooks: Hook[]; rules: string[] }

export function parseAngles(md: string): Angle[] {
  const angles: Angle[] = []
  let cur: Angle | null = null
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trim()
    const head = /^\*\*(A\d+)\s*[—–-]\s*"([^"]+)"\s*(?:\(([^)]*)\))?\*\*/.exec(line)
    if (head) {
      cur = { id: head[1], name: head[2], summary: head[3] ?? "", hooks: [], rules: [] }
      angles.push(cur)
      continue
    }
    if (!cur) continue
    if (/^#{1,3}\s/.test(line)) {
      cur = null
      continue
    }
    const hook = /^-\s*(~~)?(H\d+)\s+"(.+?)"(~~)?\s*(.*)$/.exec(line)
    if (hook) {
      const retired = Boolean(hook[1]) || /retired/i.test(hook[5])
      cur.hooks.push({ id: hook[2], text: hook[3], note: hook[5].replace(/^\(|\)$/g, "").trim(), retired })
      continue
    }
    const rules = /^-\s*Rules:\s*(.+)$/.exec(line)
    if (rules) cur.rules.push(...rules[1].split(";").map((r) => r.trim()).filter(Boolean))
  }
  return angles
}

export function loadAngles(file: string | null): Angle[] {
  if (!file || !existsSync(fromRepo(file))) return []
  return parseAngles(readFileSync(fromRepo(file), "utf8"))
}

export type LearningRow = { id: string; date: string; tags: string; outcome: string; learning: string; applies: string }

export function loadLearnings(storeId: string, file = "learnings/LEARNINGS.md"): LearningRow[] {
  if (!existsSync(fromRepo(file))) return []
  const rows: LearningRow[] = []
  for (const line of readFileSync(fromRepo(file), "utf8").split(/\r?\n/)) {
    if (!/^\|\s*L-\d+/.test(line)) continue
    const c = line.split("|").slice(1, -1).map((x) => x.trim())
    const [id, date, tags, outcome, learning, , applies] = c
    if (!/store:(all|\w+)/.test(tags)) continue
    if (!(tags.includes("store:all") || tags.includes(`store:${storeId}`))) continue
    if (!/stage:(creative|legal|paid-ads|product)/.test(tags)) continue
    rows.push({ id, date, tags, outcome, learning, applies: applies ?? "" })
  }
  return rows
}

/** Creator formats from A8's TikTok Shop research (§2 table), if that file is in this checkout. */
export function loadFormats(file = "research/inspiration/tiktok-shop.md"): { format: string; ours: string }[] {
  if (!existsSync(fromRepo(file))) return []
  const text = readFileSync(fromRepo(file), "utf8")
  const sec = /##\s*2\.[^\n]*\n([\s\S]*?)(\n##\s|$)/.exec(text)
  if (!sec) return []
  return sec[1]
    .split("\n")
    .filter((l) => /^\|/.test(l) && !/^\|\s*-/.test(l) && !/^\|\s*Format\s*\|/i.test(l))
    .map((l) => l.split("|").map((x) => x.trim()))
    .map((c) => ({ format: c[1], ours: c[3] ?? "" }))
    .filter((f) => f.format)
}
