// Creates the local admin user from ADMIN_EMAIL / ADMIN_PASSWORD in .env. Safe to re-run.
import { spawnSync } from "node:child_process"
import { readFileSync } from "node:fs"

const env = Object.fromEntries(
  readFileSync(new URL("../.env", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)])
)
const email = process.env.ADMIN_EMAIL || env.ADMIN_EMAIL
const password = process.env.ADMIN_PASSWORD || env.ADMIN_PASSWORD
if (!email || !password) {
  console.log("ADMIN_EMAIL / ADMIN_PASSWORD not set; skipping admin user.")
  process.exit(0)
}
const r = spawnSync("npx", ["medusa", "user", "-e", email, "-p", password], { encoding: "utf8" })
const out = `${r.stdout}${r.stderr}`
if (r.status === 0) console.log(`Admin user ready: ${email} (password in .env)`)
else if (/already exists/i.test(out)) console.log(`Admin user ${email} already exists.`)
else {
  console.error(out)
  process.exit(r.status ?? 1)
}
