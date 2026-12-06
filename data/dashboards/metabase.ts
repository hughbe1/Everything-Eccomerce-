// Tiny Metabase API client for the LOCAL preview instance (dashboards/docker-compose.yml).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { join } from "node:path";
import { DATA_DIR } from "../src/db.ts";

export const MB_URL = process.env.METABASE_URL || "http://localhost:3030";
const STATE_FILE = join(DATA_DIR, "dashboards", ".metabase-local.json"); // git-ignored

export type State = {
  email?: string;
  password?: string;
  databaseId?: number;
  collectionId?: number;
  cards: Record<string, number>;
  dashboards: Record<string, number>;
};

export function loadState(): State {
  const s: State = existsSync(STATE_FILE) ? JSON.parse(readFileSync(STATE_FILE, "utf8")) : { cards: {}, dashboards: {} };
  s.email = process.env.METABASE_ADMIN_EMAIL || s.email;
  s.password = process.env.METABASE_ADMIN_PASSWORD || s.password;
  return s;
}

export function saveState(s: State) {
  writeFileSync(STATE_FILE, `${JSON.stringify(s, null, 2)}\n`, { mode: 0o600 });
}

export async function api<T = any>(method: string, path: string, body?: unknown, session?: string): Promise<T> {
  const res = await fetch(`${MB_URL}/api${path}`, {
    method,
    headers: { "content-type": "application/json", ...(session ? { "x-metabase-session": session } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${text.slice(0, 400)}`);
  return (text ? JSON.parse(text) : null) as T;
}

export async function waitForMetabase(timeoutMs = 180_000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    try {
      const h = await api<{ status: string }>("GET", "/health");
      if (h.status === "ok") return;
    } catch {
      // still starting
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error(`Metabase at ${MB_URL} did not become healthy. Start it with: npm run dashboards:up`);
}

/** First run: complete Metabase's setup with a random local-only admin password (saved, git-ignored). */
export async function login(state: State): Promise<string> {
  const props = await api<{ "setup-token"?: string; "has-user-setup"?: boolean }>("GET", "/session/properties");
  if (props["setup-token"] && !props["has-user-setup"]) {
    state.email = state.email || "owner@localhost.invalid";
    state.password = state.password || `${randomBytes(12).toString("base64url")}9a`;
    const r = await api<{ id: string }>("POST", "/setup", {
      token: props["setup-token"],
      user: { email: state.email, password: state.password, first_name: "Owner", last_name: "Local", site_name: "Growth dashboards (local)" },
      prefs: { site_name: "Growth dashboards (local)", site_locale: "en", allow_tracking: false },
    });
    saveState(state);
    return r.id;
  }
  if (!state.email || !state.password) {
    throw new Error("Metabase is already set up but no login is saved. Set METABASE_ADMIN_EMAIL and METABASE_ADMIN_PASSWORD in data/.env.");
  }
  const r = await api<{ id: string }>("POST", "/session", { username: state.email, password: state.password });
  return r.id;
}
