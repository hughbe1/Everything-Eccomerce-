# Privacy rules for the data layer

> Applies to everything in `data/` and anything that reads the `analytics` schemas.
> Written 2026-12-06 by the data agent. **Not legal advice**: the owner's UK GDPR position should be checked by a professional before any benchmark is sold (`knowledge/08` §4b says the same).

## 1. The rules
1. **No personal data in the analytics schema.** No emails, names, addresses, postcodes, phone numbers, IP addresses, device ids, free-text messages or customer ids. A test (`test/database.test.ts`, "no personal data columns") fails the build if a column with one of those names appears in `analytics` or `analytics_export`.
2. **Counts, money and our own ids only.** Order ids, product names, SKUs, campaign names and post ids are kept. They identify things we sell, not people.
3. **Anything that leaves the database is an aggregate of at least 10 records** (`analytics.settings.min_aggregate_n`, default 10). Only the `analytics_export` schema may be read by anything outside the business, and every view in it drops groups under that number. Sample rows never appear there.
4. **Sample data stays labelled** (`is_sample`, ids starting `SAMPLE-`) and is hidden from every KPI view unless `show_sample_data` is on. Run `npm run seed:clear` before reading any dashboard for a decision.
5. **No raw platform data is resold.** Meta, TikTok, Stripe and Medusa data feed our own dashboards; only our own aggregated benchmarks could ever be sold, after legal review (`knowledge/08` §4b).

## 2. Why order ids and the repeat-rate design are acceptable
- Medusa (`public` schema, A1) holds the personal data: customers, emails, addresses. The analytics views read it **inside the database** and return only order-level money and timing.
- Repeat rate needs to know whether two orders came from the same customer. Instead of exposing a customer id (or a hash of one, which is still personal data under UK GDPR because it is pseudonymous), `analytics.medusa_order_facts` returns, per order, the times of the same customer's previous two orders. Repeat rate is computed from those timestamps. No customer key ever leaves Medusa's tables.
- An order id on its own is not personal data for us as an analytics user, but it can be joined back to Medusa by anyone with Medusa access. That is why the `analytics` schema is internal only (§4) and the export layer never contains order ids.
- Small numbers: a dashboard row that says "1 refund in Jersey this week" could point at one person. Internal dashboards can show it (the owner is already allowed to see that order); exports cannot (rule 3).

## 3. The 10-record rule in practice
| Where | How it's enforced |
|---|---|
| `analytics_export.weekly_pillar_kpis` | `having count(*) >= analytics.min_n()` (orders per week × pillar × channel) |
| `analytics_export.monthly_conversion` | ≥ 10 orders **and** ≥ 10 days of sessions per group |
| `analytics_export.monthly_cpa_ranges` | ≥ 10 platform purchases per group |
| `analytics_export.experiment_outcomes` | ≥ 10 experiments per group |
| Future benchmarks API | Reads `analytics_export` only (role `benchmarks_api`), see `api/benchmarks.openapi.yaml` |
Groups are by **pillar**, never by store, once more than one store exists, so a benchmark can't be traced to one brand. Until then, the export views are designed but nothing should be shared.

## 4. Access
| Role | Can read | Used by |
|---|---|---|
| Database owner (postgres / service role) | everything | migrations, importer |
| `analytics_reader` | `analytics`, `analytics_export` (read-only) | Metabase (the local `metabase_local` login is a member) |
| `benchmarks_api` | `analytics_export` only | the future paid API |
| `anon`, `authenticated` (Supabase API roles) | **nothing** in `analytics` | revoked in `0006`; tested |
Production Metabase gets its own login, created by the owner, made a member of `analytics_reader`, password stored only in the hosting dashboard (A6, D-032).

## 5. Retention
| Data | Kept for | Why / how |
|---|---|---|
| Medusa orders and customers (A1, not this schema) | 6 years after the financial year | HMRC record-keeping for company accounts; personal fields can be minimised after that |
| Waitlist emails (`marketing.waitlist`, A4) | Until unsubscribe, or 12 months after launch if never converted | Consent-based; the analytics view keeps only daily counts, which survive deletion |
| Analytics rows (`analytics`) | Indefinitely | No personal data; this is the dataset the business is building |
| Sample rows | Until `npm run seed:clear` | Preview only |
| Metabase query logs | 90 days (set in Metabase admin when hosted) | Logs can contain filter values |
Deleting a customer in Medusa (an erasure request) removes them from the analytics views automatically, because the views read Medusa live. Already-aggregated counts are not personal data and stay.

## 6. UK GDPR lawful basis notes (draft for the privacy notice, A7)
| Processing | Lawful basis (Art. 6) | Note |
|---|---|---|
| Using order data for our own business analytics (KPIs, dashboards) | Legitimate interests | Low impact: internal, aggregated, no profiling of individuals. Do a short LIA (legitimate interests assessment) and mention analytics in the privacy notice |
| Building anonymised benchmarks from aggregates | Legitimate interests, on data that is anonymised before it leaves | Anonymisation must be robust: ≥ 10 records, grouped by pillar across stores, no ids. Check with the ICO's anonymisation guidance before selling |
| Waitlist and marketing emails | Consent (and PECR for emails) | A4 stores the consent text and time |
| Ad-platform data (spend, clicks) | Not personal data at our level (campaign aggregates) | Platform terms still apply: don't resell raw platform data |
| Website sessions (GA4/Plausible) | Consent for non-essential cookies (PECR) | Only daily session counts are stored here |
Group marketing across brands (Quiet Space Ltd runs several wellness brands) needs consent that names the group; that wording belongs to A7's privacy notice.
