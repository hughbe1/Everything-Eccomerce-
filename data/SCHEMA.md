# Analytics schema: what's in it and what it assumes

> Data agent, 2026-12-06. Migrations in `migrations/` (plain SQL, numbered from 0002; 0001 is the waitlist agent's).
> Every file is safe to run twice. CI applies them with `psql` in order; `npm run migrate` does the same with bookkeeping.

## 1. Files
| File | What |
|---|---|
| `0002_analytics_core.sql` | `analytics` schema; settings; `stores` (+ 'all' = portfolio); `sales_channel_map`; ledgers (`experiments`, `experiment_variants`, `learnings`, `decisions`); `daily_traffic`, `email_list_daily`, `content_posts`, `ad_spend`; `kpi_targets`; `cost_assumptions`; sample tables |
| `0003_research_and_economics.sql` | `benchmarks`, `competitors`, `competitor_signals`, `unit_economics` (+ `unit_economics_latest`, `breakeven_planned`) for the future ROAS model |
| `0004_source_views.sql` | `analytics.refresh_source_views()`: guarded views `medusa_order_facts`, `dice_rolls`, `waitlist_daily`, and `order_facts` (real + sample) |
| `0005_kpi_views.sql` | `order_economics`, `daily_kpis`, `weekly_scorecard`, `repeat_rate()`, `breakeven`, `gate_checks` / `gate_status`, `growth_daily`, `content_post_performance`, `paid_ads_daily` / `paid_ads_weekly`, `experiment_results`, `experiment_summary`, `sample_data_status` |
| `0006_privacy_and_access.sql` | roles `analytics_reader`, `benchmarks_api`; revokes for `anon`/`authenticated`; `analytics_export` views (≥ 10 records) |
| `design/subscriptions.sql` | **Design only**, not applied: `subscriptions` for the Ritual store |

## 2. Multi-store, pillar and channel
- Every fact row has `store_id` and `pillar` (D-020). `stores` holds sleep (rest), studio (movement), ritual (ritual), apparel (other, parked) and `all` (portfolio rows such as decisions).
- Order-level rows and ad spend also have `channel` ∈ `web` / `meta` / `tiktok_shop` (D-028). `ad_spend` has `platform` (where the money goes: meta, tiktok, google…) **and** `channel` (where the order happens).
- Channel of a Medusa order: `sales_channel_map` by sales channel name (`sleep` → web, `sleep-tiktok-shop` → tiktok_shop), then the sales channel's `metadata.source = 'tiktok_shop'`, then `order.metadata.channel = 'meta'` or `order.metadata.utm_source` ∈ facebook/instagram/meta/fb/ig → `meta`; otherwise `web`. **Meta Shop orders check out on our site, so they land in the `sleep` channel; the storefront (A3) must save `utm_source` (or `channel`) in the order metadata for them to show as `meta`.**

## 3. Medusa tables used, verified 2026-12-06
Checked against a database migrated by A1's backend (`origin/agent/backend`, `@medusajs/*` 2.23.2), by reading `information_schema` in A1's local Postgres (read only). Schema-only fixture: `test/fixtures/medusa-2.23.2-orders.sql` (regenerate with `pg_dump --schema-only -t` on the tables below, then drop foreign keys to other tables).
| Table | Columns used | Verified |
|---|---|---|
| `"order"` | id, customer_id, sales_channel_id, status (enum: pending, completed, draft, archived, canceled, requires_action), is_draft_order, currency_code, metadata, created_at, deleted_at, version | ✅ |
| `order_summary` | order_id, version, totals → `original_order_total` | ✅ (key name from `@medusajs/order` code) |
| `order_item` | order_id, version, item_id, quantity, unit_price, deleted_at | ✅ |
| `order_line_item` | id, variant_sku, product_title, unit_price, deleted_at | ✅ |
| `order_shipping` + `order_shipping_method` | order_id, version, shipping_method_id / id, amount | ✅ |
| `order_payment_collection` → `payment` → `refund` | order_id, payment_collection_id / id, payment_collection_id / payment_id, amount, deleted_at | ✅ |
| `sales_channel` | id, name, metadata (`store`, `pillar`, `source`) | ✅ (A1 seeds `sleep` with `{pillar}` and `sleep-tiktok-shop` with `{store, pillar, source}`) |
Assumptions (each one is a test in `test/database.test.ts`):
1. Amounts are **major units** (59 = £59), as Medusa v2 stores them. Only GBP orders are counted.
2. Medusa versions orders: only rows whose `version` equals the order's current version are used.
3. Orders counted: not deleted, not draft, status not `draft`/`canceled`.
4. Discounts = item total + delivery − `original_order_total` (never below 0). This is right while prices are VAT-inclusive (they are, D-016/A1). If prices ever become tax-exclusive, switch to summing `order_line_item_adjustment`.
5. Refunds = sum of `refund.amount` through the order's payment collections. TikTok Shop refunds that are mirrored as Medusa returns without a refund row won't appear: A1's TikTok import design (§3b of `handover/notes/backend.md`) should create a refund row.
6. Analytics and Medusa share one database (Supabase). If they're ever split, the views need a foreign data wrapper or a nightly copy.

## 4. KPI mapping (formulas are knowledge/08 §2, word for word in `0005`)
- Gross sales = items × quantity + delivery charged. Revenue = gross − discounts − refunds, where refunds = returns + dice-roll refunds.
- **Dice cost** is shown on its own and counted as soon as a 6 is rolled (pending refunds count). Contribution margin is therefore "after dice". Refund rate excludes dice refunds (a promotion, not a return).
- COGS = landed cost per unit from `unit_economics` (by SKU, else product name; `actual` beats quotes). `cogs_complete = false` when any line has no cost.
- Postage and fees come from `cost_assumptions` (dated, sourced; TikTok Shop includes 9% commission, £0.50 self-ship and an assumed 15% creator cut).
- Repeat rate (90-day) uses each order's previous two order times (no customer ids), see privacy.md §2.
- Break-even ROAS = revenue ÷ contribution before ads; break-even CPA = contribution before ads per order. From actual orders once a store has ≥ 10 in 28 days, else from planned unit economics.

## 5. Dice-roll table (A2), assumed shape
`analytics.dice_rolls` reads the table named in `analytics.settings.dice_roll_table` (default `public.dice_roll`) and needs:
| Column | Type | Meaning |
|---|---|---|
| order_id | text, **unique** | Medusa order id; one roll per paid order |
| roll | 1–6 | the roll |
| won | boolean | roll = 6 |
| refund_amount | numeric, null if not won | items total refunded (delivery never refunded, D-015). Unit set by `dice_refund_amount_unit`: `major` (pounds, default, like Medusa) or `minor` (pence, like the storefront preview type in `agent/checkout`) |
| status | text | `no_win`, `refund_pending`, `refunded` (from A3's preview type); `failed`/`void`/`canceled` are treated as no cost |
| created_at | timestamptz | when rolled |
If the table or any column is missing, the view is an empty stub and everything else still works. After A2 merges: set the table name if different, then `npm run views:refresh`.

## 6. Waitlist (A4)
`analytics.waitlist_daily` counts `marketing.waitlist` rows per London day × store × source, using `consented_at` (fallback `created_at`), `store_id` (default sleep) and `source` when those columns exist. No email ever enters `analytics`.

## 7. Feeds still to build (owner/other agents)
| Table | Filled by | Status |
|---|---|---|
| `daily_traffic` | GA4/Plausible daily export (n8n, D-005) | not built |
| `email_list_daily` | email tool export | not built |
| `content_posts` | manual CSV or platform APIs | not built |
| `ad_spend` | Meta/TikTok Ads API (n8n) or CSV | not built; empty until spend starts (D-003) |
| ledgers, research | `npm run import` | ✅ |
