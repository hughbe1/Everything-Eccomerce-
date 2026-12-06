// npm run dashboards:sync
// Pushes dashboards/definitions.ts into the local Metabase (creates or updates in place), using a
// read-only database login that is a member of analytics_reader (privacy.md §4).
// Also writes dashboards/DASHBOARDS.md: every card with its SQL and formula.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { connect, DATA_DIR } from "../src/db.ts";
import { dashboards, type CardDef, type DashboardDef } from "./definitions.ts";
import { api, loadState, login, saveState, waitForMetabase, type State } from "./metabase.ts";

const DB_NAME = "Analytics (local)";
const COLLECTION = "Growth dashboards";
// Inside docker-compose Metabase reaches Postgres as "postgres:5432".
const PG_HOST = process.env.METABASE_DB_HOST || "postgres";
const PG_PORT = Number(process.env.METABASE_DB_PORT || 5432);
const PG_DB = process.env.METABASE_DB_NAME || "analytics";
// Local-only read-only login for Metabase. Production uses its own secret (A6).
const RO_USER = "metabase_local";
const RO_PASS = "metabase_local";

export function writeDocs() {
  const out: string[] = [
    "# Growth dashboards: cards, SQL and formulas",
    "",
    "> Generated from `dashboards/definitions.ts` by `npm run dashboards:docs` (or `dashboards:sync`). Don't edit by hand.",
    "> KPI formulas: `knowledge/08-analytics-dashboards` §2. Gates: `knowledge/00-strategy` §3. `{{store}}` is the Store filter.",
    "",
  ];
  for (const d of dashboards) {
    out.push(`## ${d.title}`, "", d.description, "", `![${d.title} at phone width](screenshots/${d.key}.png)`, "");
    for (const c of d.cards) {
      out.push(`### ${c.title}`, "", `- **Formula / meaning:** ${c.formula}`, `- **Chart:** ${c.display}`, "", "```sql", c.sql.trim(), "```", "");
    }
  }
  writeFileSync(join(DATA_DIR, "dashboards", "DASHBOARDS.md"), out.join("\n"));
}

async function ensureReadOnlyLogin() {
  const client = await connect();
  try {
    await client.query(`do $$ begin
      if not exists (select 1 from pg_roles where rolname = '${RO_USER}') then
        create role ${RO_USER} login password '${RO_PASS}' in role analytics_reader;
      end if; end $$`);
  } finally {
    await client.end();
  }
}

async function ensureDatabase(session: string, state: State): Promise<number> {
  const list = await api<{ data: { id: number; name: string }[] }>("GET", "/database", undefined, session);
  const found = list.data.find((d) => d.name === DB_NAME);
  const details = { host: PG_HOST, port: PG_PORT, dbname: PG_DB, user: RO_USER, password: RO_PASS, ssl: false, "schema-filters-type": "inclusion", "schema-filters-patterns": "analytics,analytics_export" };
  if (found) {
    state.databaseId = found.id;
    await api("POST", `/database/${found.id}/sync_schema`, {}, session);
    return found.id;
  }
  const db = await api<{ id: number }>("POST", "/database", { engine: "postgres", name: DB_NAME, details, is_full_sync: true }, session);
  state.databaseId = db.id;
  return db.id;
}

async function ensureCollection(session: string, state: State): Promise<number> {
  const cols = await api<{ id: number | string; name: string; archived?: boolean }[]>("GET", "/collection", undefined, session);
  const found = cols.find((c) => c.name === COLLECTION && !c.archived && typeof c.id === "number");
  if (found) return (state.collectionId = found.id as number);
  const c = await api<{ id: number }>("POST", "/collection", { name: COLLECTION, description: "Built from data/dashboards/definitions.ts", parent_id: null }, session);
  return (state.collectionId = c.id);
}

function cardPayload(c: CardDef, dbId: number, collectionId: number) {
  const tags: Record<string, unknown> = {};
  if (c.sql.includes("{{store}}")) {
    tags.store = { id: "store-tag", name: "store", "display-name": "Store", type: "text", default: "sleep", required: true };
  }
  return {
    name: c.title,
    description: c.formula,
    display: c.display,
    collection_id: collectionId,
    visualization_settings: { ...(c.settings ?? {}), "card.description": c.formula },
    dataset_query: { type: "native", database: dbId, native: { query: c.sql, "template-tags": tags } },
  };
}

async function syncDashboard(d: DashboardDef, session: string, state: State) {
  const dbId = state.databaseId!;
  const colId = state.collectionId!;
  const cardIds: Record<string, number> = {};
  for (const c of d.cards) {
    const stateKey = `${d.key}/${c.key}`;
    const payload = cardPayload(c, dbId, colId);
    const existing = state.cards[stateKey];
    let id: number | undefined;
    if (existing) {
      try {
        await api("PUT", `/card/${existing}`, { ...payload, archived: false }, session);
        id = existing;
      } catch {
        id = undefined;
      }
    }
    if (!id) id = (await api<{ id: number }>("POST", "/card", payload, session)).id;
    state.cards[stateKey] = id;
    cardIds[c.key] = id;
  }
  let dashId = state.dashboards[d.key];
  if (dashId) {
    try {
      await api("GET", `/dashboard/${dashId}`, undefined, session);
    } catch {
      dashId = 0;
    }
  }
  if (!dashId) {
    dashId = (await api<{ id: number }>("POST", "/dashboard", { name: d.title, description: d.description, collection_id: colId }, session)).id;
  }
  state.dashboards[d.key] = dashId;
  // Lay cards out left to right on the 24-column grid; phones stack them in this order.
  let row = 0, col = 0, rowH = 0;
  const dashcards = d.cards.map((c, i) => {
    if (col + c.w > 24) {
      row += rowH;
      col = 0;
      rowH = 0;
    }
    const dc = {
      id: -(i + 1),
      card_id: cardIds[c.key],
      row, col, size_x: c.w, size_y: c.h,
      parameter_mappings: c.sql.includes("{{store}}")
        ? [{ parameter_id: "store", card_id: cardIds[c.key], target: ["variable", ["template-tag", "store"]] }]
        : [],
      visualization_settings: {},
    };
    col += c.w;
    rowH = Math.max(rowH, c.h);
    return dc;
  });
  await api("PUT", `/dashboard/${dashId}`, {
    name: d.title,
    description: d.description,
    collection_id: colId,
    width: "full",
    parameters: [{ id: "store", name: "Store", slug: "store", type: "string/=", sectionId: "string", default: ["sleep"] }],
    dashcards,
  }, session);
  return dashId;
}

if (process.argv.includes("--docs-only")) {
  writeDocs();
  console.log("Wrote dashboards/DASHBOARDS.md");
} else {
  await waitForMetabase();
  const state = loadState();
  const session = await login(state);
  await ensureReadOnlyLogin();
  await ensureDatabase(session, state);
  await ensureCollection(session, state);
  saveState(state);
  for (const d of dashboards) {
    const id = await syncDashboard(d, session, state);
    saveState(state);
    console.log(`${d.title.padEnd(40)} ${process.env.METABASE_URL || "http://localhost:3030"}/dashboard/${id}`);
  }
  writeDocs();
  console.log("Wrote dashboards/DASHBOARDS.md");
}
