/** Small RFC 4180 CSV reader/writer (quotes, escaped quotes, commas and newlines inside quotes). */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let quoted = false
  const src = text.replace(/^﻿/, "")
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"'
          i++
        } else quoted = false
      } else field += c
    } else if (c === '"') quoted = true
    else if (c === ",") {
      row.push(field)
      field = ""
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++
      row.push(field)
      rows.push(row)
      row = []
      field = ""
    } else field += c
  }
  if (field !== "" || row.length) {
    row.push(field)
    rows.push(row)
  }
  const nonEmpty = rows.filter((r) => r.some((f) => f.trim() !== ""))
  if (!nonEmpty.length) return []
  const header = nonEmpty[0].map((h) => h.trim())
  return nonEmpty.slice(1).map((r) => Object.fromEntries(header.map((h, i) => [h, (r[i] ?? "").trim()])))
}

/** Reads the first GitHub-flavoured markdown table in a file as rows keyed by header. */
export function parseMarkdownTable(text: string): Record<string, string>[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim())
  const start = lines.findIndex((l, i) => l.startsWith("|") && /^\|[\s:|-]+\|$/.test(lines[i + 1] ?? ""))
  if (start < 0) return []
  const cells = (l: string) => l.replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim())
  const header = cells(lines[start])
  const out: Record<string, string>[] = []
  for (let i = start + 2; i < lines.length && lines[i].startsWith("|"); i++) {
    const c = cells(lines[i])
    out.push(Object.fromEntries(header.map((h, j) => [h, c[j] ?? ""])))
  }
  return out
}
