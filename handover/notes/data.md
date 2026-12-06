# Data layer notes (agent A5, 2026-12-06)

> Branch `agent/data`. Owns `data/**` (not `data/migrations/0001_waitlist.sql`). Run instructions: `data/README.md`. Schema and assumptions: `data/SCHEMA.md`.
> Nothing here is final. The coordinator copies accepted rows into `decisions/DECISIONS.md` / `learnings/LEARNINGS.md`.

## 1. What I built
- **Analytics schema** (`data/migrations/0002`–`0006`, plain SQL, idempotent, apply cleanly to plain Postgres 17 with Supabase's roles, as A6's CI does):
  - Every fact row has `store_id` + `pillar`; order rows and `ad_spend` also have `channel` (web / meta / tiktok_shop, D-028); `ad_spend` has `platform` + `channel`.
  - Tables: stores, settings, sales_channel_map, experiments, experiment_variants, learnings, decisions, daily_traffic, email_list_daily, content_posts, ad_spend, kpi_targets, cost_assumptions (dated, sourced), benchmarks, competitors, competitor_signals, unit_economics, plus sample tables.
  - **Guarded views over other agents' tables**, rebuilt by `analytics.refresh_source_views()` / `npm run views:refresh`: Medusa orders (A1), the dice-roll table (A2), the waitlist (A4). Missing tables → empty stubs with the same columns, so dashboards never break.
  - **KPI views** with the exact `knowledge/08` §2 formulas: daily_kpis, weekly_scorecard (store × channel, + all channels, + portfolio, traffic lights vs targets), repeat rate (90-day), break-even ROAS/CPA, gate checks/status (G1–G3, `knowledge/00` §3), growth, paid ads, experiment results (z-test confidence).
  - **Privacy:** no personal-data columns (tested); `analytics_export` views drop groups under 10 records; `anon`/`authenticated` revoked; roles `analytics_reader` (Metabase) and `benchmarks_api` (future API).
- **Importer** (TypeScript, Node ≥ 22.22, `npm run import`): REGISTRY + EXP-### files, LEARNINGS, DECISIONS, and A8's research (competitors 11, competitor signals 59, TikTok Shop benchmarks 22, unit economics 44 rows). Reads research from `origin/agent/research` while it isn't merged. A second run reports every row unchanged. Unparseable tables are listed, not guessed (§3).
- **Dashboards:** Metabase v0.57.6 (open source) in `data/dashboards/docker-compose.yml`; 4 dashboards / 39 cards defined in `data/dashboards/definitions.ts`, pushed by `npm run dashboards:sync`, each card with its SQL and formula (also in `data/dashboards/DASHBOARDS.md`). Phone-width screenshots in `data/dashboards/screenshots/` (taken with SAMPLE data on, labelled on the page).
- **Sample seed** (`npm run seed:sample` / `seed:clear`): 10 weeks of made-up Sleep data, `is_sample = true`, ids `SAMPLE-…`, hidden unless `show_sample_data` is on, never exported.
- **Design only:** `data/api/benchmarks.openapi.yaml` (valid OpenAPI 3.1, "UK wellness DTC", API key + rate limits sketched), `data/design/subscriptions.sql` (Ritual).
- **Tests:** 19 passing (`npm test`), typecheck clean. Uses a throwaway database per test file.

### Medusa columns: verified, not assumed
Checked 2026-12-06 against A1's database migrated by `agent/backend` (Medusa 2.23.2), read-only, via `information_schema`: `order`, `order_summary` (`totals.original_order_total`), `order_item`, `order_line_item`, `order_shipping`, `order_shipping_method`, `order_payment_collection`, `payment`, `refund`, `sales_channel` (incl. A1's metadata `store`/`pillar`/`source`). A schema-only dump is the test fixture. Full list and assumptions: `data/SCHEMA.md` §3.

### Dice roll: assumed shape (A2 hasn't created it yet)
`public.dice_roll` (configurable) with `order_id` unique, `roll`, `won`, `refund_amount`, `status` (`no_win` / `refund_pending` / `refunded`, from A3's preview type), `created_at`. Amount unit is a setting (`major` pounds by default; `minor` if A2 stores pence like the preview type). `SCHEMA.md` §5.

## 2. How to run / test
```bash
cd data && npm install && npm run db:up && npm run migrate && npm run import
npm run seed:sample && npm run dashboards:up && npm run dashboards:sync   # preview at http://localhost:3030
npm test && npm run typecheck
```
On this Mac the `docker compose` plugin isn't installed; `data/scripts/compose.sh` uses whichever of `docker compose` / `docker-compose` exists.

## 3. Left / known gaps
- **Feeds not built:** sessions (GA4/Plausible), email list counts, content post metrics, ad spend (Meta/TikTok APIs). Tables exist; n8n jobs or CSV loads are next (after launch, T3-HANDOVER/04 §6).
- **Not loaded from A8's files** (listed by the importer each run): competitors §3–4 (qualitative), TikTok Shop §2, §5 and three rules without a number, suppliers §2 (product scores) and §3 (supplier list). Proposal: `product_scores` and `suppliers` tables later if the ROAS model needs them.
- **Meta orders** only show as `meta` if the storefront saves `utm_source` (or `metadata.channel = 'meta'`) on the order. **A3/A2 task.**
- **TikTok Shop refunds** need a Medusa refund row when imported (A1 design §3b), or they won't count.
- **Cost assumptions** (2% + 25p payment fee, £2.75 postage, TikTok 9% + £0.50 + 15% creator) come from A8's research, not vendor pages: re-verify before trusting contribution margin.
- **Production Metabase** hosting is A6's (Hetzner, D-032): needs its own DB login in `analytics_reader` (secret in the host only), and `METABASE_DB_HOST` etc. set for `dashboards:sync`.
- Gate G2 "≥ 2 angles" and G3 "supply 3×" are manual checks (shown as such).
- Repeat rate for the portfolio row adds stores together (a customer of two stores counts twice).

## 4. Owner tasks (each ≤ 45 min)
1. Open the preview (`npm run dashboards:up && npm run dashboards:sync`) and say which cards you'd actually look at weekly; delete the rest. (20 min)
2. Before launch, check the starting targets in `analytics.kpi_targets` (CVR 1.5–3%, refund < 5%, repeat > 15%). (10 min)
3. Confirm the real Stripe/PayPal fee and Royal Mail postage so `cost_assumptions` can be updated. (20 min)
4. Later, with an adviser: the UK GDPR / ICO anonymisation check in `data/privacy.md` §6 before any benchmark is shared. (not now)

## 5. Proposed decisions (for the coordinator)
| ID | Decision | Why | Alternatives | Revisit when | Status |
|---|---|---|---|---|---|
| D-033 | Analytics lives in the same Supabase database as Medusa (schema `analytics`), reading Medusa through guarded views | Live numbers, no sync job, erasure in Medusa flows through automatically | Separate analytics DB + nightly copy | Medusa DB load or Supabase plan limits | Proposed |
| D-034 | Metabase (open source, self-hosted) for the growth dashboards; definitions kept as code in `data/dashboards/` | Free, SQL-native, reads our DB directly (knowledge/08 §4b "Read" layer) | Looker Studio (needs connectors), paid Polar/Triple Whale | Revenue > ~£20–30k/mo (knowledge/08 §3) | Proposed |
| D-035 | Any number leaving the database summarises ≥ 10 records and is grouped by pillar, never by store | Anonymisation for the future data product | k = 5; store-level benchmarks | Legal review before first sale | Proposed |
| D-036 | Dice refunds count as a cost in contribution margin from the moment a 6 is rolled, and are excluded from refund rate | Refund rate should measure returns; the dice is a promotion (D-015) | Count dice refunds as returns | First 200 orders (D-015 review) | Proposed |

## 6. Proposed learnings
| ID | Date | Tags | Outcome | Learning | Evidence | Applies when |
|---|---|---|---|---|---|---|
| L-010 | 2026-12-06 | `store:all` `stage:analytics` | ⚠️ Gotcha | Medusa v2 keeps several versions of an order's items, shipping and summary rows; analytics must join on the order's current `version` or totals are multiplied | `data/test/database.test.ts` (stale version row ignored) | Any SQL over Medusa order tables |
| L-011 | 2026-12-06 | `store:all` `stage:analytics` | ⚠️ Gotcha | Repeat rate can be computed without customer ids by carrying each order's previous-order timestamps, which keeps pseudonymous ids out of the analytics schema | `data/privacy.md` §2 | Any KPI needing "same customer" logic |
