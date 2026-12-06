// Database tests: migrations, guarded Medusa / dice / waitlist views, KPI formulas, privacy,
// importer idempotency and the sample seed. Needs a Postgres (see data/README.md "Tests").
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrate, refreshSourceViews, REPO_ROOT, DATA_DIR } from "../src/db.ts";
import { runImport } from "../src/importer/load.ts";
import { clearSample, seedSample } from "../src/seed-sample.ts";
import { fixture, migratedDb, tempDb, type TempDb } from "./helpers.ts";

describe("migrations on an empty database", () => {
  let db: TempDb;
  before(async () => (db = await tempDb()));
  after(async () => db.drop());

  test("apply, then re-apply with nothing to do", async () => {
    const first = await migrate(db.client);
    assert.ok(first.every((r) => r.action === "applied"));
    const second = await migrate(db.client);
    assert.ok(second.every((r) => r.action === "unchanged"));
  });

  test("without Medusa, A2 or A4 tables the source views are empty stubs", async () => {
    const lines = await refreshSourceViews(db.client);
    assert.ok(lines.some((l) => l.startsWith("medusa_order_facts: stub")));
    assert.ok(lines.some((l) => l.startsWith("dice_rolls: stub")));
    assert.ok(lines.some((l) => l.startsWith("waitlist_daily: stub")));
    for (const v of ["order_facts", "daily_kpis", "weekly_scorecard", "gate_status", "paid_ads_weekly", "experiment_results", "growth_daily"]) {
      const { rowCount } = await db.client.query(`select * from analytics.${v}`);
      assert.ok(rowCount !== null, v);
    }
  });
});

describe("guarded views over Medusa 2.23.2, the dice roll and the waitlist", () => {
  let db: TempDb;
  const q = async (sql: string, p: unknown[] = []) => (await db.client.query(sql, p)).rows;

  before(async () => {
    db = await migratedDb();
    await db.client.query(fixture("medusa-2.23.2-orders.sql"));
    // A2's dice-roll table: the shape assumed in data/SCHEMA.md §5.
    await db.client.query(`create table public.dice_roll (id text primary key, order_id text not null unique, roll smallint not null,
      won boolean not null, refund_amount numeric, status text not null, created_at timestamptz not null default now())`);
    // A4's waitlist (0001): only the columns we count by; emails never reach analytics.
    await db.client.query(`create schema marketing; create table marketing.waitlist (id bigserial primary key, email text not null,
      consented_at timestamptz not null, created_at timestamptz not null default now(), source text, store_id text default 'sleep')`);
    await db.client.query(`insert into marketing.waitlist (email, consented_at, source) values
      ('a@example.com', '2026-12-01 10:00+00', 'tiktok'), ('b@example.com', '2026-12-01 23:30+00', 'tiktok'),
      ('c@example.com', '2026-12-02 09:00+00', 'instagram')`);
    await db.client.query(`
      insert into public.sales_channel (id, name, metadata) values
        ('sc_web', 'sleep', '{"pillar":"rest","dice_roll":{"enabled":true}}'),
        ('sc_tt', 'sleep-tiktok-shop', '{"store":"sleep","pillar":"rest","source":"tiktok_shop"}');
      insert into public."order" (id, customer_id, sales_channel_id, status, version, currency_code, metadata, created_at, is_draft_order) values
        ('o1', 'cus_1', 'sc_web', 'completed', 2, 'gbp', null, '2026-12-01 12:00+00', false),
        ('o2', 'cus_1', 'sc_web', 'completed', 1, 'gbp', null, '2026-12-02 12:00+00', false),
        ('o3', 'cus_2', 'sc_tt',  'completed', 1, 'gbp', null, '2026-12-02 13:00+00', false),
        ('o4', 'cus_3', 'sc_web', 'draft',     1, 'gbp', null, '2026-12-02 14:00+00', true),
        ('o5', 'cus_3', 'sc_web', 'canceled',  1, 'gbp', null, '2026-12-02 15:00+00', false),
        ('o6', 'cus_4', 'sc_web', 'pending',   1, 'gbp', '{"utm_source":"instagram"}', '2026-12-02 16:00+00', false);
      insert into public.order_line_item (id, title, variant_sku, product_title, unit_price, raw_unit_price) values
        ('li_set', 'Silk Sleep Set', 'SLP-SET-MIST-KING', 'Silk Sleep Set', 59, '{}'),
        ('li_case', 'Silk Pillowcase', 'SLP-CASE-MIST-KING', 'Silk Pillowcase', 39, '{}'),
        ('li_mask', 'Eye Mask', 'SLP-MASK-MID', 'Contoured Eye Mask', 24, '{}'),
        ('li_pair', 'Pillowcase Pair', 'SLP-PAIR-OAT-STD', 'Silk Pillowcase Pair', 69, '{}'),
        ('li_x', 'Draft item', 'X', 'X', 500, '{}'),
        ('li_y', 'Canceled item', 'Y', 'Y', 500, '{}'),
        ('li_z', 'Mask', 'SLP-MASK-MID', 'Contoured Eye Mask', 24, '{}');
      insert into public.order_item (id, order_id, version, item_id, quantity, raw_quantity, unit_price, fulfilled_quantity, shipped_quantity,
        return_requested_quantity, return_received_quantity, return_dismissed_quantity, written_off_quantity) values
        ('oi_old', 'o1', 1, 'li_set', 5, '{}', 59, 0,0,0,0,0,0),   -- stale version, must be ignored
        ('oi_1a', 'o1', 2, 'li_set', 1, '{}', 59, 0,0,0,0,0,0),
        ('oi_1b', 'o1', 2, 'li_case', 1, '{}', 39, 0,0,0,0,0,0),
        ('oi_2', 'o2', 1, 'li_mask', 1, '{}', 24, 0,0,0,0,0,0),
        ('oi_3', 'o3', 1, 'li_pair', 1, '{}', 69, 0,0,0,0,0,0),
        ('oi_4', 'o4', 1, 'li_x', 1, '{}', 500, 0,0,0,0,0,0),
        ('oi_5', 'o5', 1, 'li_y', 1, '{}', 500, 0,0,0,0,0,0),
        ('oi_6', 'o6', 1, 'li_z', 1, '{}', 24, 0,0,0,0,0,0);
      insert into public.order_summary (id, order_id, version, totals) values
        ('os_1', 'o1', 2, '{"original_order_total": 88}'),
        ('os_2', 'o2', 1, '{"original_order_total": 27.95}'),
        ('os_3', 'o3', 1, '{"original_order_total": 69}'),
        ('os_6', 'o6', 1, '{"original_order_total": 27.95}');
      insert into public.order_shipping_method (id, name, amount, raw_amount) values
        ('sm_2', 'Tracked 48', 3.95, '{}'), ('sm_6', 'Tracked 48', 3.95, '{}');
      insert into public.order_shipping (id, order_id, version, shipping_method_id) values
        ('osh_2', 'o2', 1, 'sm_2'), ('osh_6', 'o6', 1, 'sm_6');
      insert into public.payment_collection (id, currency_code, amount, raw_amount) values ('pc_1', 'gbp', 88, '{}'), ('pc_2', 'gbp', 27.95, '{}');
      insert into public.order_payment_collection (id, order_id, payment_collection_id) values ('opc_1', 'o1', 'pc_1'), ('opc_2', 'o2', 'pc_2');
      insert into public.payment (id, amount, raw_amount, currency_code, provider_id, payment_collection_id, payment_session_id) values
        ('pay_1', 88, '{}', 'gbp', 'pp_stripe', 'pc_1', 'ps_1'), ('pay_2', 27.95, '{}', 'gbp', 'pp_stripe', 'pc_2', 'ps_2');
      insert into public.refund (id, amount, raw_amount, payment_id) values ('ref_dice', 88, '{}', 'pay_1'), ('ref_return', 24, '{}', 'pay_2');
      insert into public.dice_roll (id, order_id, roll, won, refund_amount, status) values
        ('d1', 'o1', 6, true, 88, 'refunded'), ('d2', 'o2', 3, false, null, 'no_win'), ('d6', 'o6', 6, true, 24, 'refund_pending');
    `);
    const lines = await refreshSourceViews(db.client);
    assert.ok(lines.some((l) => l.startsWith("medusa_order_facts: real")), lines.join("\n"));
    assert.ok(lines.some((l) => l.startsWith("dice_rolls: real")));
    assert.ok(lines.some((l) => l.startsWith("waitlist_daily: real")));
  });
  after(async () => db.drop());

  test("order facts: latest version only, drafts and cancels out, channel, dice and refunds split", async () => {
    const rows = await q(`select order_id, store_id, pillar, channel, item_gross::float, shipping_charged::float, discounts::float,
      refunds::float, dice_won, dice_refund::float, is_first_order, prev_order_at is not null as has_prev
      from analytics.medusa_order_facts order by order_id`);
    assert.deepEqual(rows.map((r) => r.order_id), ["o1", "o2", "o3", "o6"]);
    const [o1, o2, o3, o6] = rows;
    assert.deepEqual([o1.item_gross, o1.shipping_charged, o1.discounts, o1.refunds, o1.dice_won, o1.dice_refund], [98, 0, 10, 0, true, 88]);
    assert.deepEqual([o2.item_gross, o2.shipping_charged, o2.discounts, o2.refunds, o2.dice_won, o2.is_first_order, o2.has_prev], [24, 3.95, 0, 24, false, false, true]);
    assert.deepEqual([o3.store_id, o3.pillar, o3.channel, o3.dice_won], ["sleep", "rest", "tiktok_shop", false]);
    assert.deepEqual([o6.channel, o6.dice_refund], ["meta", 24], "a pending dice refund already counts as cost");
  });

  test("KPI formulas (knowledge/08 §2)", async () => {
    const [k] = await q(`select sum(orders)::int orders, sum(revenue)::float revenue, sum(refunded_orders)::int refunded,
      sum(dice_cost)::float dice, sum(gross_sales)::float gross, sum(discounts)::float disc, sum(refunds)::float refunds
      from analytics.daily_kpis where store_id = 'sleep'`);
    // Gross 98 + 27.95 + 69 + 27.95 = 222.90; discounts 10; refunds = return 24 + dice 88 + dice 24 = 136.
    assert.equal(k.orders, 4);
    assert.equal(k.gross, 222.9);
    assert.equal(k.disc, 10);
    assert.equal(k.refunds, 136);
    assert.equal(k.dice, 112);
    assert.ok(Math.abs(k.revenue - (222.9 - 10 - 136)) < 0.001, "Revenue = gross sales − discounts − refunds");
    assert.equal(k.refunded, 1, "dice refunds are not returns: only o2 is a refunded order");
    const [w] = await q(`select refund_rate::float, aov::float, orders from analytics.weekly_scorecard
      where store_id = 'sleep' and channel = 'all'`);
    assert.equal(w.refund_rate, 0.25);
    assert.equal(w.aov, Math.round((76.9 / 4) * 100) / 100);
  });

  test("repeat rate uses previous-order times, not customer ids", async () => {
    const [r] = await q(`select * from analytics.repeat_rate('sleep', '2026-12-06')`);
    assert.equal(Number(r.customers), 3); // cus_1, cus_2, cus_4
    assert.equal(Number(r.repeat_customers), 1); // cus_1
  });

  test("waitlist becomes counts per London day, no emails", async () => {
    const rows = await q(`select day::text, source, signups from analytics.waitlist_daily where not is_sample order by day, source`);
    // London is on GMT in December, so 23:30 UTC on 1 Dec is still 1 Dec.
    assert.deepEqual(rows, [
      { day: "2026-12-01", source: "tiktok", signups: 2 },
      { day: "2026-12-02", source: "instagram", signups: 1 },
    ]);
    const cols = (await q(`select column_name from information_schema.columns where table_schema = 'analytics' and table_name = 'waitlist_daily'`)).map((r) => r.column_name);
    assert.ok(!cols.includes("email"));
  });

  test("no personal data columns anywhere in the analytics schemas", async () => {
    const bad = await q(`select table_name, column_name from information_schema.columns
      where table_schema in ('analytics', 'analytics_export')
        and column_name ~* '^(email|email_address|customer_email|first_name|last_name|full_name|phone|address|address_1|address_2|postal_code|postcode|ip|ip_address|customer_id|user_agent)$'`);
    assert.deepEqual(bad, []);
  });

  test("export views drop groups under min_n records, and roles are fenced", async () => {
    assert.equal((await q("select * from analytics_export.weekly_pillar_kpis")).length, 0, "4 orders < 10");
    // Web has 2 orders in the week (o1, o2): visible at min_n = 2, hidden at 3.
    await q("update analytics.settings set value = '3' where key = 'min_aggregate_n'");
    assert.equal((await q("select * from analytics_export.weekly_pillar_kpis")).length, 0);
    await q("update analytics.settings set value = '2' where key = 'min_aggregate_n'");
    assert.ok((await q("select * from analytics_export.weekly_pillar_kpis")).length > 0);
    await q("update analytics.settings set value = '10' where key = 'min_aggregate_n'");

    await q("set role benchmarks_api");
    try {
      await q("select * from analytics_export.weekly_pillar_kpis");
      await assert.rejects(q("select * from analytics.order_facts"), /permission denied/);
    } finally {
      await q("reset role");
    }
    await q("set role anon");
    try {
      await assert.rejects(q("select * from analytics.daily_kpis"), /permission denied/);
    } finally {
      await q("reset role");
    }
    await q("set role analytics_reader");
    try {
      const rows = await q("select * from analytics.weekly_scorecard");
      assert.ok(rows.length > 0, "Metabase's role can read the KPI views");
    } finally {
      await q("reset role");
    }
  });

  test("dice amounts in pence are converted when the setting says minor", async () => {
    await q("update analytics.settings set value = 'minor' where key = 'dice_refund_amount_unit'");
    await refreshSourceViews(db.client);
    const [d] = await q("select refund_amount_gbp::float as v from analytics.dice_rolls where order_id = 'o1'");
    assert.equal(d.v, 0.88);
    await q("update analytics.settings set value = 'major' where key = 'dice_refund_amount_unit'");
    await refreshSourceViews(db.client);
  });
});

describe("importer", () => {
  let db: TempDb;
  let root: string;
  before(async () => {
    db = await migratedDb();
    root = mkdtempSync(join(tmpdir(), "ledgers-"));
    for (const d of ["experiments", "learnings", "decisions"]) cpSync(join(REPO_ROOT, d), join(root, d), { recursive: true });
    mkdirSync(join(root, "research", "inspiration"), { recursive: true });
    cpSync(join(DATA_DIR, "test", "fixtures", "research"), join(root, "research", "inspiration"), { recursive: true });
  });
  after(async () => {
    rmSync(root, { recursive: true, force: true });
    await db.drop();
  });

  test("loads the ledgers and research, and a second run changes nothing", async () => {
    const first = await runImport(db.client, { repoRoot: root });
    const by = Object.fromEntries(first.counts.map((c) => [c.table, c]));
    assert.ok(by["analytics.learnings"].inserted >= 9);
    assert.ok(by["analytics.decisions"].inserted >= 32);
    assert.ok(by["analytics.competitors"].inserted >= 10);
    assert.ok(by["analytics.benchmarks"].inserted >= 20);
    assert.ok(by["analytics.unit_economics"].inserted >= 40);
    const second = await runImport(db.client, { repoRoot: root });
    for (const c of second.counts) assert.equal(c.inserted + c.updated, 0, `${c.table} changed on a re-run`);
    const [d] = (await db.client.query("select pillar, store_id from analytics.decisions where decision_id = 'D-014'")).rows;
    assert.deepEqual(d, { pillar: "all", store_id: "all" });
    const [l] = (await db.client.query("select pillar from analytics.learnings where learning_id = 'L-006'")).rows;
    assert.equal(l.pillar, "rest");
  });

  test("break-even lines come from the imported unit economics", async () => {
    const [b] = (await db.client.query("select breakeven_roas::float, basis from analytics.breakeven where store_id = 'sleep'")).rows;
    assert.equal(b.basis, "planned_unit_economics");
    assert.ok(b.breakeven_roas > 1.5 && b.breakeven_roas < 5, String(b.breakeven_roas));
  });
});

describe("sample data", () => {
  let db: TempDb;
  before(async () => (db = await migratedDb()));
  after(async () => db.drop());

  test("is visible only while show_sample_data is on, never exported, and clears fully", async () => {
    const r = await seedSample(db.client, { endDay: "2026-12-06" });
    assert.ok(r.orders > 100);
    const count = async (sql: string) => Number((await db.client.query(sql)).rows[0].n);
    assert.ok((await count("select count(*) n from analytics.weekly_scorecard where is_sample")) > 0);
    assert.equal(await count("select count(*) n from analytics_export.weekly_pillar_kpis"), 0, "sample rows never leave");
    await db.client.query("update analytics.settings set value = 'false' where key = 'show_sample_data'");
    assert.equal(await count("select count(*) n from analytics.daily_kpis"), 0);
    assert.equal(await count("select count(*) n from analytics.paid_ads_weekly"), 0);
    await clearSample(db.client);
    assert.equal(await count("select count(*) n from analytics.sample_order_facts"), 0);
    assert.equal(await count("select count(*) n from analytics.ad_spend where is_sample"), 0);
  });
});
