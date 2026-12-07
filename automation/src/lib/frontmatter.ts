/**
 * Minimal YAML-ish front matter for our own queue files and A7's copy files:
 * `key: value` lines, values are strings, numbers, booleans, null or [a, b] lists.
 * Values we write are JSON-encoded, so they round-trip exactly.
 */
export type FrontMatter = Record<string, unknown>

export function splitFrontMatter(text: string): { data: FrontMatter; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text)
  if (!m) return { data: {}, body: text }
  const data: FrontMatter = {}
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(":")
    if (i < 1 || /^\s/.test(line)) continue
    data[line.slice(0, i).trim()] = parseValue(line.slice(i + 1).trim())
  }
  return { data, body: text.slice(m[0].length) }
}

function parseValue(v: string): unknown {
  if (v === "") return ""
  try {
    return JSON.parse(v)
  } catch {
    /* not JSON */
  }
  if (/^\[.*\]$/.test(v))
    return v
      .slice(1, -1)
      .split(",")
      .map((s) => s.trim().replace(/^["']|["']$/g, ""))
      .filter(Boolean)
  if (v === "true" || v === "false") return v === "true"
  if (v === "null" || v === "~") return null
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v)
  return v.replace(/^["']|["']$/g, "")
}

export function renderFrontMatter(data: FrontMatter): string {
  const lines = Object.entries(data)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
  return `---\n${lines.join("\n")}\n---\n`
}
