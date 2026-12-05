// Drops and recreates the LOCAL database (docker compose). Refuses anything not on localhost.
import { readFileSync } from "node:fs"
import { spawnSync } from "node:child_process"

const line = readFileSync(new URL("../.env", import.meta.url), "utf8")
  .split("\n")
  .find((l) => l.startsWith("DATABASE_URL="))
const url = new URL(line.slice("DATABASE_URL=".length))
if (!["localhost", "127.0.0.1"].includes(url.hostname)) {
  console.error(`Refusing to reset a non-local database (${url.hostname}).`)
  process.exit(1)
}
const db = url.pathname.slice(1)
const cwd = new URL("../..", import.meta.url)
// Prefer `docker compose`; fall back to the standalone `docker-compose` binary.
const compose = spawnSync("docker", ["compose", "version"], { stdio: "ignore" }).status === 0
  ? ["docker", ["compose"]]
  : ["docker-compose", []]
const run = (sql) =>
  spawnSync(compose[0], [...compose[1], "exec", "-T", "postgres", "psql", "-U", url.username, "-d", "postgres", "-c", sql], {
    cwd,
    stdio: "inherit",
  })
const drop = run(`DROP DATABASE IF EXISTS "${db}" WITH (FORCE);`)
if (drop.status !== 0) process.exit(drop.status ?? 1)
const create = run(`CREATE DATABASE "${db}";`)
process.exit(create.status ?? 1)
