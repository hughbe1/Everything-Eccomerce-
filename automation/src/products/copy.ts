/** Product copy written by the content agent (content/products/<handle>.md, content/marketplace/listings.md). Read-only. */
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { fromRepo } from "../lib/paths.ts"
import { splitFrontMatter } from "../lib/frontmatter.ts"
import type { StoreConfig } from "../lib/config.ts"

export type ProductCopy = {
  file: string | null
  description: string | null
  bullets: string[]
  listing_title: string | null
  placeholders: string[]
}

export function loadCopy(store: StoreConfig, handle: string, title: string): ProductCopy {
  const out: ProductCopy = { file: null, description: null, bullets: [], listing_title: null, placeholders: [] }
  if (store.copy_dir) {
    const rel = join(store.copy_dir, `${handle}.md`)
    const file = fromRepo(rel)
    if (existsSync(file)) {
      const { data, body } = splitFrontMatter(readFileSync(file, "utf8"))
      out.file = rel
      out.description = typeof data.description === "string" ? data.description : null
      const short = /##\s+The short version\s*\n([\s\S]*?)(\n##\s|$)/.exec(body)
      if (short) out.bullets = short[1].split("\n").filter((l) => /^\s*-\s+/.test(l)).map((l) => l.replace(/^\s*-\s+/, "").trim())
      out.placeholders = [...new Set(body.match(/\{\{[A-Z_]+\}\}/g) ?? [])]
    }
  }
  if (store.listings_file && existsSync(fromRepo(store.listings_file))) {
    const text = readFileSync(fromRepo(store.listings_file), "utf8")
    const esc = title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    const section = new RegExp(`##\\s+${esc}\\s*·[^\\n]*\\n([\\s\\S]*?)(\\n##\\s|$)`).exec(text)
    const t = section && /\*\*Title \(\d+\):\*\*\s*(.+)/.exec(section[1])
    if (t) out.listing_title = t[1].trim()
  }
  return out
}
