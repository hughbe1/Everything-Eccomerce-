// The growth dashboards, as code. `npm run dashboards:sync` pushes them into Metabase;
// `npm run dashboards:docs` writes DASHBOARDS.md (every card, its SQL and its KPI formula).
// Every query reads the analytics views, which hide sample rows unless show_sample_data is on.
// {{store}} is the dashboard's Store filter (sleep, studio, ritual, or all for the portfolio).

export type Display = "scalar" | "smartscalar" | "line" | "bar" | "area" | "table" | "row" | "combo";

export type CardDef = {
  key: string;
  title: string;
  /** The KPI formula (knowledge/08 §2) or what the card shows. Shown as the card description. */
  formula: string;
  display: Display;
  sql: string;
  /** Grid position on Metabase's 24-column grid (phones stack cards in this order). */
  w: number;
  h: number;
  settings?: Record<string, unknown>;
};

export type DashboardDef = {
  key: string;
  title: string;
  description: string;
  cards: CardDef[];
};

const STORE = "{{store}}";
/** Latest finished-or-current week for the chosen store, all channels. */
const SCORE = `analytics.weekly_scorecard where store_id = ${STORE} and channel = 'all'`;

const banner: CardDef = {
  key: "sample-banner",
  title: "Data status",
  formula: "Says whether SAMPLE (made-up) rows are switched on. Real decisions need 'Real data only.'",
  display: "scalar",
  sql: "select banner from analytics.sample_data_status",
  w: 24, h: 2,
};

const trend = (key: string, title: string, column: string, formula: string, fmt: Record<string, unknown> = {}): CardDef => ({
  key, title, formula, display: "smartscalar",
  sql: `select week_start, ${column} from ${SCORE} order by week_start`,
  w: 6, h: 3,
  settings: { "graph.dimensions": ["week_start"], "graph.metrics": [column], column_settings: { [`["name","${column}"]`]: fmt } },
});

const GBP = { currency: "GBP", number_style: "currency", currency_style: "symbol" };
const PCT = { number_style: "percent", decimals: 1 };

export const dashboards: DashboardDef[] = [
  // ------------------------------------------------------------------ 1. weekly scorecard
  {
    key: "weekly-scorecard",
    title: "1 · Weekly scorecard",
    description: "Are we making money, where is it leaking, are we through the gate? Weeks start Monday (Europe/London). Formulas: knowledge/08 §2; gates: knowledge/00-strategy §3.",
    cards: [
      banner,
      trend("revenue", "Revenue (this week vs last)", "revenue", "Gross sales − discounts − refunds (refunds include dice-roll refunds)", GBP),
      trend("orders", "Orders", "orders", "Count of paid, non-cancelled orders"),
      trend("cvr", "Conversion rate", "conversion_rate", "Orders ÷ sessions (target 1.5–3%)", PCT),
      trend("aov", "AOV", "aov", "Revenue ÷ orders", GBP),
      trend("cm", "Contribution margin (after dice)", "contribution_margin", "Revenue − COGS − postage − fees − ad spend; the dice cost is inside revenue via refunds (target > 0)", GBP),
      trend("dice", "Dice-roll cost", "dice_cost", "Sum of dice refunds for rolled 6s (pending counts), D-015. Expected ≈ 1/6 of own-store item value", GBP),
      trend("refund-rate", "Refund rate (returns)", "refund_rate", "Refunded orders ÷ orders; dice refunds excluded (target Sleep < 5%)", PCT),
      trend("repeat", "Repeat rate (90-day)", "repeat_rate_90d", "Customers with 2+ orders ÷ customers, 90 days to week end (target > 15%)", PCT),
      {
        key: "lights", title: "This week by channel, with traffic lights",
        formula: "Same formulas per channel (web / meta / tiktok_shop) and in total. Lights: green on target, amber within 20%, red off, grey no target or no data",
        display: "table",
        sql: `select channel, sessions, orders, conversion_rate, aov, revenue, dice_cost, contribution_margin, refund_rate, repeat_rate_90d,
       cvr_light, margin_light, refund_light, repeat_light, mer_light
from analytics.weekly_scorecard
where store_id = ${STORE} and week_start = (select max(week_start) from analytics.weekly_scorecard where store_id = ${STORE})
order by channel = 'all' desc, channel`,
        w: 24, h: 5,
      },
      {
        key: "gates", title: "Validation gates (G1 → G2 → G3)",
        formula: "G1 organic signal, G2 paid micro-test, G3 scale (knowledge/00-strategy §3). 'pass (manual check pending)' = all automatic checks pass",
        display: "table",
        sql: `select gate, status, checks_passed || ' / ' || checks_automatic as automatic_checks, failing
from analytics.gate_status where store_id = ${STORE} order by gate`,
        w: 12, h: 4,
      },
      {
        key: "gate-checks", title: "Gate evidence",
        formula: "Each check with its value and threshold. passed empty = manual owner check",
        display: "table",
        sql: `select gate, check_name, value, threshold, passed, note from analytics.gate_checks where store_id = ${STORE} order by gate, check_name`,
        w: 12, h: 4,
      },
      {
        key: "rev-cm", title: "Revenue and contribution margin by week",
        formula: "Revenue = gross sales − discounts − refunds; contribution margin = revenue − COGS − postage − fees − ad spend",
        display: "line",
        sql: `select week_start, revenue, contribution_margin, ad_spend from ${SCORE} order by week_start`,
        w: 12, h: 5,
        settings: { "graph.dimensions": ["week_start"], "graph.metrics": ["revenue", "contribution_margin", "ad_spend"] },
      },
      {
        key: "rev-channel", title: "Revenue by channel",
        formula: "Own store (web), Meta (checkout on our site) and TikTok Shop (on-platform checkout, synced into Medusa), D-028",
        display: "bar",
        sql: `select week_start, channel, revenue from analytics.weekly_scorecard
where store_id = ${STORE} and channel <> 'all' order by week_start, channel`,
        w: 12, h: 5,
        settings: { "graph.dimensions": ["week_start", "channel"], "graph.metrics": ["revenue"], "stackable.stack_type": "stacked" },
      },
      {
        key: "weeks", title: "Week by week",
        formula: "All the scorecard numbers, newest first",
        display: "table",
        sql: `select week_start, sessions, orders, conversion_rate, aov, revenue, discounts, refunds, dice_wins, dice_cost, cogs, cogs_complete,
       shipping_cost, fees, ad_spend, contribution_margin, refund_rate, repeat_rate_90d, mer, cpa
from ${SCORE} order by week_start desc`,
        w: 24, h: 6,
      },
      {
        key: "targets", title: "Targets in use",
        formula: "analytics.kpi_targets: starting assumptions from knowledge/08 §2; replace after 4 weeks of real data",
        display: "table",
        sql: `select kpi, direction, target_min, target_max, unit, store_id as set_for, source from analytics.kpi_targets
where store_id in (${STORE}, 'all') order by kpi`,
        w: 24, h: 4,
      },
    ],
  },
  // ------------------------------------------------------------------ 2. growth
  {
    key: "growth",
    title: "2 · Growth: waitlist, content, email",
    description: "The G1 inputs: sign-ups, organic posts and how they travel, email list growth. Counts only, never addresses (data/privacy.md).",
    cards: [
      banner,
      {
        key: "waitlist-total", title: "Waitlist sign-ups (total)", formula: "Sum of daily sign-ups (marketing.waitlist via a count-only view). G1 needs ≥ 100",
        display: "scalar", sql: `select coalesce(sum(waitlist_signups), 0) as signups from analytics.growth_daily where store_id = ${STORE}`, w: 8, h: 3,
      },
      {
        key: "email-week", title: "Email list growth (this week)", formula: "New subscribers this week (knowledge/08 §2)",
        display: "smartscalar",
        sql: `select week_start, sum(email_new_subscribers) as new_subscribers from analytics.growth_daily where store_id = ${STORE} group by 1 order by 1`,
        w: 8, h: 3, settings: { "graph.dimensions": ["week_start"], "graph.metrics": ["new_subscribers"] },
      },
      {
        key: "posts-28", title: "Organic posts, last 28 days", formula: "G1 needs 20–30 posts over 3–4 weeks",
        display: "scalar",
        sql: `select count(*) as posts from analytics.content_post_performance where store_id = ${STORE} and not is_paid and posted_on > current_date - 28`,
        w: 8, h: 3,
      },
      {
        key: "waitlist-daily", title: "Waitlist sign-ups per day, by source", formula: "Count of sign-ups per London day, split by source (utm/source column)",
        display: "bar",
        sql: `select day, source, sum(signups) as signups from analytics.waitlist_daily
where (store_id = ${STORE} or ${STORE} = 'all') and (not is_sample or analytics.show_sample()) group by 1, 2 order by 1`,
        w: 12, h: 5, settings: { "graph.dimensions": ["day", "source"], "graph.metrics": ["signups"], "stackable.stack_type": "stacked" },
      },
      {
        key: "list-size", title: "Waitlist total and email list size", formula: "Running waitlist total; email list size from the email tool export",
        display: "line",
        sql: `select day, waitlist_total, email_list_size from analytics.growth_daily where store_id = ${STORE} order by day`,
        w: 12, h: 5, settings: { "graph.dimensions": ["day"], "graph.metrics": ["waitlist_total", "email_list_size"] },
      },
      {
        key: "content-weekly", title: "Posts and views per week", formula: "Organic posts per week and the views they got",
        display: "combo",
        sql: `select week_start, sum(organic_posts) as posts, sum(post_views) as views, sum(post_link_clicks) as link_clicks
from analytics.growth_daily where store_id = ${STORE} group by 1 order by 1`,
        w: 24, h: 5,
        settings: { "graph.dimensions": ["week_start"], "graph.metrics": ["posts", "views"], series_settings: { posts: { display: "bar", axis: "right" }, views: { display: "line" } } },
      },
      {
        key: "top-posts", title: "Top posts (views vs median)", formula: "views ÷ the account's median views; G1 needs one post at ≥ 3x. Click rate = link clicks ÷ views",
        display: "table",
        sql: `select posted_on, platform, series, format, hook, views, views_vs_median, link_clicks, click_rate
from analytics.content_post_performance where store_id = ${STORE} and not is_paid order by views desc nulls last limit 15`,
        w: 24, h: 6,
      },
    ],
  },
  // ------------------------------------------------------------------ 3. paid ads
  {
    key: "paid-ads",
    title: "3 · Paid ads",
    description: "Empty until spend starts (D-003: no ads before G1). Platform CPA/ROAS are the ad platform's attribution; MER and blended CPA use our own orders.",
    cards: [
      banner,
      trend("mer", "MER (blended ROAS)", "mer", "Total revenue ÷ total ad spend (target ≥ break-even ROAS × 1.3)"),
      trend("cpa", "Blended CPA", "cpa", "Ad spend ÷ new customers (target ≤ break-even CPA)", GBP),
      trend("spend", "Ad spend", "ad_spend", "Sum of spend across platforms", GBP),
      {
        key: "breakeven", title: "Break-even ROAS / CPA", formula: "Break-even ROAS = price ÷ contribution before ads; break-even CPA = contribution before ads. From actual orders (28 days, ≥ 10 orders) or planned unit economics",
        display: "table", sql: `select breakeven_roas, breakeven_cpa_gbp, basis from analytics.breakeven where store_id = ${STORE}`, w: 6, h: 3,
      },
      {
        key: "mer-vs-be", title: "MER vs break-even line", formula: "Weekly MER against break-even ROAS and the G3 line (× 1.3)",
        display: "line",
        sql: `select week_start, mer, breakeven_roas, round(breakeven_roas * 1.3, 2) as g3_line from ${SCORE} and ad_spend > 0 order by week_start`,
        w: 12, h: 5, settings: { "graph.dimensions": ["week_start"], "graph.metrics": ["mer", "breakeven_roas", "g3_line"] },
      },
      {
        key: "spend-platform", title: "Spend by platform and channel", formula: "Spend per week; platform = where money is spent, channel = where the order happens",
        display: "bar",
        sql: `select week_start, platform || ' → ' || channel as platform_channel, sum(spend_gbp) as spend
from analytics.paid_ads_weekly where store_id = ${STORE} group by 1, 2 order by 1`,
        w: 12, h: 5, settings: { "graph.dimensions": ["week_start", "platform_channel"], "graph.metrics": ["spend"], "stackable.stack_type": "stacked" },
      },
      {
        key: "campaigns", title: "Campaigns, last 4 weeks", formula: "CPA = spend ÷ platform purchases; ROAS = platform purchase value ÷ spend; vs break-even ROAS",
        display: "table",
        sql: `select platform, channel, campaign, sum(spend_gbp) as spend, sum(purchases) as purchases,
       round(sum(spend_gbp) / nullif(sum(purchases), 0), 2) as cpa_platform,
       round(sum(purchase_value_gbp) / nullif(sum(spend_gbp), 0), 2) as roas_platform,
       max(breakeven_roas) as breakeven_roas
from analytics.paid_ads_weekly where store_id = ${STORE} and week_start > current_date - 28
group by 1, 2, 3 order by spend desc`,
        w: 24, h: 5,
      },
      {
        key: "creatives", title: "Creatives, last 4 weeks", formula: "CTR = clicks ÷ impressions (G2 trend line: CTR ≥ 1.5%); CPA and ROAS as above",
        display: "table",
        sql: `select platform, campaign, creative, sum(spend_gbp) as spend, sum(impressions) as impressions,
       round(sum(clicks)::numeric / nullif(sum(impressions), 0), 4) as ctr, sum(purchases) as purchases,
       round(sum(spend_gbp) / nullif(sum(purchases), 0), 2) as cpa_platform,
       round(sum(purchase_value_gbp) / nullif(sum(spend_gbp), 0), 2) as roas_platform,
       case when sum(purchase_value_gbp) / nullif(sum(spend_gbp), 0) >= max(breakeven_roas) then 'above' else 'below' end as vs_breakeven
from analytics.paid_ads_weekly where store_id = ${STORE} and week_start > current_date - 28
group by 1, 2, 3 order by spend desc`,
        w: 24, h: 6,
      },
    ],
  },
  // ------------------------------------------------------------------ 4. experiments
  {
    key: "experiments",
    title: "4 · Experiments and learnings",
    description: "Tests from experiments/REGISTRY.md and EXP-### files (loaded by `npm run import`). ≥ 95% = significant, 80–95% = directional (knowledge/07).",
    cards: [
      banner,
      {
        key: "exp-status", title: "Tests by status", formula: "Count of experiments per status",
        display: "row",
        sql: `select status, sum(experiments) as experiments from analytics.experiment_summary where store_id = ${STORE} or ${STORE} = 'all' or store_id = 'all' group by 1 order by 2 desc`,
        w: 8, h: 4, settings: { "graph.dimensions": ["status"], "graph.metrics": ["experiments"] },
      },
      {
        key: "exp-running", title: "Running now", formula: "Status running, with planned end date",
        display: "table",
        sql: `select exp_id, name, stage, channel, started_on, ended_on as planned_end from analytics.experiments
where status = 'running' and (store_id = ${STORE} or ${STORE} = 'all' or store_id = 'all') and (not is_sample or analytics.show_sample()) order by started_on`,
        w: 16, h: 4,
      },
      {
        key: "exp-results", title: "Results by variant", formula: "rate = conversions ÷ units; lift = rate ÷ control rate − 1; confidence = two-proportion z-test, two-sided",
        display: "table",
        sql: `select exp_id, name, status, variant, is_control, units, conversions, rate, lift_vs_control, confidence, reading
from analytics.experiment_results where (store_id = ${STORE} or ${STORE} = 'all' or store_id = 'all') and variant is not null
order by started_on desc nulls last, exp_id, variant`,
        w: 24, h: 6,
      },
      {
        key: "learnings", title: "Latest learnings", formula: "learnings/LEARNINGS.md as rows (newest first)",
        display: "table",
        sql: `select learning_id, learned_on, outcome, stage, learning from analytics.learnings
where store_id in (${STORE}, 'all') or ${STORE} = 'all' order by learning_id desc limit 12`,
        w: 24, h: 6,
      },
      {
        key: "decisions", title: "Decisions to revisit", formula: "decisions/DECISIONS.md: proposed decisions and their revisit trigger",
        display: "table",
        sql: `select decision_id, decided_on, status, decision, revisit_when from analytics.decisions where status = 'proposed' order by decision_id desc`,
        w: 24, h: 5,
      },
    ],
  },
];
