import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

/** automation/ */
export const AUTOMATION_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..")
/** repo root (one level above automation/) */
export const REPO_ROOT = resolve(AUTOMATION_DIR, "..")

export const fromRepo = (p: string) => resolve(REPO_ROOT, p)
export const fromAutomation = (p: string) => resolve(AUTOMATION_DIR, p)
