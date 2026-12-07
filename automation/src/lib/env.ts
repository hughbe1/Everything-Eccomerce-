import { existsSync, readFileSync } from "node:fs"
import { fromAutomation } from "./paths.ts"

/** Loads automation/.env into process.env (without overriding real env vars). No dependency needed. */
export function loadDotEnv(file = fromAutomation(".env")): void {
  if (!existsSync(file)) return
  for (const raw of readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith("#")) continue
    const eq = line.indexOf("=")
    if (eq < 1) continue
    const key = line.slice(0, eq).trim()
    let value = line.slice(eq + 1).trim()
    if (/^(['"]).*\1$/.test(value)) value = value.slice(1, -1)
    if (process.env[key] === undefined && value !== "") process.env[key] = value
  }
}

export const envFlag = (name: string) => /^(1|true|yes)$/i.test(process.env[name] ?? "")
