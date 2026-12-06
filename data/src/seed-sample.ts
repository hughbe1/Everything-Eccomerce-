// SAMPLE DATA for previewing the dashboards before the store has real orders.
// Every row written here has is_sample = true (or lives in a sample_* table), ids start with
// "SAMPLE-", and the KPI views hide it unless analytics.settings.show_sample_data = 'true'.
//
//   npm run seed:sample   writes ~10 weeks of made-up data for the Sleep store and turns display on
//   npm run seed:clear    deletes every sample row and turns display off
//
// The numbers are invented (deterministic random), shaped like the plan: organic only for the
// first weeks, then a small Meta test, then TikTok. They are NOT forecasts.
import type pg from "pg";
import { fileURLToPath } from "node:url";
import { connect } from "./db.ts";

/** Small deterministic PRNG (mulberry32) so the preview looks the same every time. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SAMPLE_TABLES_FLAGGED = [
  "analytics.daily_traffic", "analytics.email_list_daily", "analytics.content_posts", "analytics.ad_spend",
  "analytics.experiment_variants", "analytics.experiments", "analytics.benchmarks", "analytics.competitor_signals",
  "analytics.unit_economics",
];

export async function clearSample(client: pg.Client) {
  for (const t of SAMPLE_TABLES_FLAGGED) await client.query(`delete from ${t} where is_sample`);
  await client.query("delete from analytics.sample_order_facts");
  await client.query("delete from analytics.sample_waitlist_daily");
  await client.query("update analytics.settings set value = 'false', updated_at = now() where key = 'show_sample_data'");
}

function iso(d: Date) {
  return d.toISOString().slice(0, 10);
}

export async function seedSample(client: pg.Client, opts: { endDay?: string; weeks?: number } = {}) {
  const rand = rng(20261206);
  const weeks = opts.weeks ?? 10;
  const end = new Date(`${opts.endDay ?? iso(new Date())}T12:00:00Z`);
  const start = new Date(end.getTime() - (weeks * 7 - 1) * 86_400_000);
  const days: Date[] = [];
  for (let d = new Date(start); d <= end; d = new Date(d.getTime() + 86_400_000)) days.push(d);
  const store = "sleep";
  const pillar = "rest";
  const products = [
    { name: "Silk Sleep Set", price: 59, cost: 24, weight: 0.45 },
    { name: "Pillowcase Pair", price: 69, cost: 27.5, weight: 0.15 },
    { name: "Single pillowcase", price: 39, cost: 13, weight: 0.15 },
    { name: "Contoured silk eye mask", price: 24, cost: 5.2, weight: 0.15 },
    { name: "Silk scrunchies 3-pack", price: 15, cost: 2.7, weight: 0.1 },
  ];
  const pick = () => {
    let r = rand();
    for (const p of products) if ((r -= p.weight) <= 0) return p;
    return products[0];
  };
  const paidMetaFrom = Math.floor(days.length * 0.5);
  const tiktokFrom = Math.floor(days.length * 0.65);

  await client.query("begin");
  try {
    await clearSample(client);
    let orderNo = 0;
    let listSize = 0;
    const recent: Date[] = [];
    for (let i = 0; i < days.length; i++) {
      const d = days[i];
      const day = iso(d);
      const growth = 1 + i / days.length * 2.2;
      const channels: { ch: "web" | "meta" | "tiktok_shop"; sessions: number }[] = [
        { ch: "web", sessions: Math.round((55 + rand() * 30) * growth) },
      ];
      if (i >= paidMetaFrom) channels.push({ ch: "meta", sessions: Math.round(70 + rand() * 60) });
      if (i >= tiktokFrom) channels.push({ ch: "tiktok_shop", sessions: Math.round(40 + rand() * 50) });
      for (const c of channels) {
        await client.query(
          `insert into analytics.daily_traffic (day, store_id, pillar, channel, sessions, sessions_with_atc, source, is_sample)
           values ($1, $2, $3, $4, $5, $6, 'sample', true)`,
          [day, store, pillar, c.ch, c.sessions, Math.round(c.sessions * (0.06 + rand() * 0.04))],
        );
        const cvr = c.ch === "tiktok_shop" ? 0.028 : c.ch === "meta" ? 0.018 : 0.022;
        const orders = Math.round(c.sessions * cvr * (0.6 + rand() * 0.8));
        for (let k = 0; k < orders; k++) {
          const lines = rand() < 0.25 ? [pick(), pick()] : [pick()];
          const gross = lines.reduce((s, p) => s + p.price, 0);
          const cogs = lines.reduce((s, p) => s + p.cost, 0);
          const shipping = gross >= 35 ? 0 : 3.95;
          const discount = lines.some((p) => p.name === "Silk Sleep Set") && lines.some((p) => p.name === "Single pillowcase") ? 10 : 0;
          const dice = c.ch !== "tiktok_shop"; // D-031: own store only
          const won = dice && rand() < 1 / 6;
          const refunded = rand() < 0.03 ? Math.min(gross - discount, lines[0].price) : 0;
          const ts = new Date(d.getTime() - 10 * 3_600_000 + rand() * 12 * 3_600_000);
          const repeat = recent.length > 5 && rand() < 0.08;
          const prev = repeat ? recent[Math.floor(rand() * recent.length)] : null;
          recent.push(ts);
          if (recent.length > 300) recent.shift();
          await client.query(
            `insert into analytics.sample_order_facts (order_id, created_at, store_id, pillar, channel, item_gross, shipping_charged,
               discounts, refunds, dice_rolled, dice_won, dice_refund, cogs, units, is_first_order, prev_order_at, prev2_order_at, is_sample)
             values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, null, true)`,
            [`SAMPLE-${String(++orderNo).padStart(5, "0")}`, ts.toISOString(), store, pillar, c.ch, gross, shipping, discount,
              refunded, dice, won, won ? gross - discount : 0, cogs, lines.length, !repeat, prev?.toISOString() ?? null],
          );
        }
      }
      // Waitlist sign-ups before "launch" (first 40% of the period), email list growth all along.
      if (i < days.length * 0.4) {
        await client.query(
          `insert into analytics.sample_waitlist_daily (day, store_id, source, signups) values ($1, $2, $3, $4), ($1, $2, $5, $6)`,
          [day, store, "tiktok", Math.round(3 + rand() * 9 * growth), "instagram", Math.round(1 + rand() * 5)],
        );
      }
      const newSubs = Math.round((4 + rand() * 8) * growth);
      const unsubs = Math.round(rand() * 2);
      listSize += newSubs - unsubs;
      await client.query(
        `insert into analytics.email_list_daily (day, store_id, pillar, new_subscribers, unsubscribes, list_size, source, is_sample)
         values ($1, $2, $3, $4, $5, $6, 'sample', true)`,
        [day, store, pillar, newSubs, unsubs, listSize],
      );
      // ~5 organic posts a week, views long-tailed, one breakout.
      if (rand() < 0.72) {
        const platform = rand() < 0.6 ? "tiktok" : "instagram";
        const breakout = i === Math.floor(days.length * 0.3);
        const views = Math.round((breakout ? 18 : 1) * (400 + Math.exp(rand() * 6.5) * 2));
        await client.query(
          `insert into analytics.content_posts (post_id, store_id, pillar, platform, posted_on, format, series, hook, views, likes,
             comments, shares, saves, link_clicks, metrics_at, is_sample)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, now(), true)`,
          [`SAMPLE-POST-${day}`, store, pillar, platform, day, rand() < 0.7 ? "video" : "carousel",
            rand() < 0.5 ? "build-in-public" : "brand", "Sample hook (made up)", views,
            Math.round(views * 0.06), Math.round(views * 0.004), Math.round(views * 0.006), Math.round(views * 0.01),
            Math.round(views * (0.004 + rand() * 0.01))],
        );
      }
      // Paid: Meta test from the middle of the period, TikTok later. 2 campaigns x 3 creatives.
      const paid: { platform: string; channel: string; campaign: string; creatives: string[] }[] = [];
      if (i >= paidMetaFrom) {
        paid.push({ platform: "meta", channel: "meta", campaign: "SAMPLE Silk Set - gift angle", creatives: ["unboxing-video", "spec-honesty-static", "dice-roll-reel"] });
        paid.push({ platform: "meta", channel: "web", campaign: "SAMPLE Mask - sleep ritual angle", creatives: ["founder-talking-head", "mask-closeup", "ugc-creator-ad"] });
      }
      if (i >= tiktokFrom) {
        paid.push({ platform: "tiktok", channel: "tiktok_shop", campaign: "SAMPLE TikTok Shop - curler/Pair", creatives: ["overnight-reveal", "pair-bundle", "momme-explainer"] });
      }
      for (const p of paid) {
        for (const cr of p.creatives) {
          const spend = Math.round((5 + rand() * 9) * 100) / 100;
          const impressions = Math.round(spend * (120 + rand() * 90));
          const clicks = Math.round(impressions * (0.009 + rand() * 0.012));
          const purchases = rand() < 0.45 ? (rand() < 0.2 ? 2 : 1) : 0;
          await client.query(
            `insert into analytics.ad_spend (day, store_id, pillar, platform, channel, campaign, adset, creative, spend_gbp, impressions,
               clicks, add_to_carts, purchases, purchase_value_gbp, source, is_sample)
             values ($1, $2, $3, $4, $5, $6, 'SAMPLE adset', $7, $8, $9, $10, $11, $12, $13, 'sample', true)`,
            [day, store, pillar, p.platform, p.channel, p.campaign, cr, spend, impressions, clicks,
              Math.round(clicks * (0.05 + rand() * 0.05)), purchases, purchases * (52 + rand() * 20)],
          );
        }
      }
    }
    // Experiments: one concluded, one running (ids that can't collide with real EXP-###).
    await client.query(
      `insert into analytics.experiments (exp_id, name, store_id, pillar, stage, channel, ice, status, started_on, ended_on, result,
         learning_id, source_file, row_hash, is_sample) values
       ('SAMPLE-EXP-001', 'SAMPLE: dice-roll hook vs spec-honesty hook (Meta)', $1, $2, 'creative', 'Meta', 56, 'win', $3, $4,
        'SAMPLE: dice hook CTR higher', null, 'sample', 'sample', true),
       ('SAMPLE-EXP-002', 'SAMPLE: Pillowcase Pair shown first vs Silk Set first', $1, $2, 'store', 'site', 30, 'running', $4, null,
        null, null, 'sample', 'sample', true)`,
      [store, pillar, iso(days[paidMetaFrom]), iso(days[Math.min(days.length - 1, paidMetaFrom + 10)])],
    );
    await client.query(
      `insert into analytics.experiment_variants (exp_id, variant, is_control, units, conversions, spend_gbp, note, is_sample) values
       ('SAMPLE-EXP-001', 'A', true, 21400, 214, 150, 'impressions / link clicks', true),
       ('SAMPLE-EXP-001', 'B', false, 20900, 292, 150, 'impressions / link clicks', true),
       ('SAMPLE-EXP-002', 'A', true, 1210, 25, null, 'sessions / orders', true),
       ('SAMPLE-EXP-002', 'B', false, 1185, 29, null, 'sessions / orders', true)`,
    );
    await client.query("update analytics.settings set value = 'true', updated_at = now() where key = 'show_sample_data'");
    await client.query("commit");
    return { days: days.length, orders: orderNo, from: iso(start), to: iso(end) };
  } catch (err) {
    await client.query("rollback");
    throw err;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const client = await connect();
  try {
    if (process.argv.includes("--clear")) {
      await clearSample(client);
      console.log("Sample data deleted; show_sample_data = false. Dashboards now show real data only.");
    } else {
      const r = await seedSample(client);
      console.log(`SAMPLE data written: ${r.orders} made-up orders over ${r.days} days (${r.from} to ${r.to}).`);
      console.log("show_sample_data = true. Run `npm run seed:clear` before relying on any dashboard.");
    }
  } finally {
    await client.end();
  }
}
