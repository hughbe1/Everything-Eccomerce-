/** Review queue: automation/content-queue/<week>/<id>.md, one file per item, status draft → approved → posted. */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { renderFrontMatter, splitFrontMatter } from "../lib/frontmatter.ts"
import type { Finding } from "./lint.ts"
import type { ContentItem, ItemFields } from "./templates.ts"
import { CHANNEL_LABEL } from "./templates.ts"

const SECTIONS: [keyof ItemFields, string][] = [
  ["hook", "Hook"],
  ["script", "Script"],
  ["on_screen", "On-screen text (add in the editor, inside the safe zone)"],
  ["caption", "Caption"],
  ["higgsfield_prompt", "Higgsfield prompt (video parked, D-030: prompt only)"],
]

export function renderItem(item: ContentItem, findings: Finding[]): string {
  const { fields, ...meta } = item
  const L: string[] = [renderFrontMatter(meta as Record<string, unknown>)]
  L.push(`# ${item.angle} ${item.hook_id} · ${CHANNEL_LABEL[item.channel]} · ${item.status.toUpperCase()}`, "")
  L.push("> Edit the text below if you like, then run `npm run content:approve -- " + item.id + "` (re-checks compliance first). After posting: `npm run content:posted -- " + item.id + " --url <link>`.", "")
  for (const [k, title] of SECTIONS) {
    L.push(`## ${title}`, "")
    if (k === "higgsfield_prompt") L.push(fields[k] ? "```text\n" + fields[k] + "\n```" : "_Not needed: the owner films this for real._")
    else L.push(fields[k] || "_none_")
    L.push("")
  }
  L.push("## Compliance check", "")
  if (!findings.length) L.push("✅ No issues found.")
  for (const f of findings) L.push(`- ${f.severity === "block" ? "⛔ BLOCK" : "⚠️ warn"} \`${f.rule}\` (${f.field}): ${f.message}${f.excerpt ? ` · "${f.excerpt}"` : ""}`)
  L.push("")
  return L.join("\n")
}

export function parseItem(text: string): ContentItem {
  const { data, body } = splitFrontMatter(text)
  const fields = { hook: "", script: "", on_screen: "", caption: "", higgsfield_prompt: "" } as ItemFields
  const parts = body.split(/^## /m).slice(1)
  for (const part of parts) {
    const nl = part.indexOf("\n")
    const title = part.slice(0, nl).trim()
    let content = part.slice(nl + 1).trim()
    const key = SECTIONS.find(([, t]) => t === title)?.[0]
    if (!key) continue
    if (key === "higgsfield_prompt") {
      const m = /```text\n([\s\S]*?)\n```/.exec(content)
      content = m ? m[1] : ""
    }
    fields[key] = content === "_none_" ? "" : content
  }
  return { ...(data as Omit<ContentItem, "fields">), fields }
}

export const weekDir = (root: string, week: string) => join(root, week)

export function writeItem(root: string, item: ContentItem, findings: Finding[]): string {
  const dir = weekDir(root, item.week)
  mkdirSync(dir, { recursive: true })
  const file = join(dir, `${item.id}.md`)
  writeFileSync(file, renderItem(item, findings))
  return file
}

export function listItems(root: string): { file: string; item: ContentItem }[] {
  if (!existsSync(root)) return []
  const out: { file: string; item: ContentItem }[] = []
  for (const week of readdirSync(root, { withFileTypes: true })) {
    if (!week.isDirectory() || !/^\d{4}-W\d{2}$/.test(week.name)) continue
    for (const f of readdirSync(join(root, week.name))) {
      if (!f.endsWith(".md")) continue
      const file = join(root, week.name, f)
      out.push({ file, item: parseItem(readFileSync(file, "utf8")) })
    }
  }
  return out
}

export function findItem(root: string, id: string) {
  return listItems(root).find((x) => x.item.id === id) ?? null
}
