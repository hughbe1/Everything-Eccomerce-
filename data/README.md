# data/: analytics schema, ledger importer, growth dashboards

The database is the asset (D-014, `knowledge/08` §4b). This folder turns Medusa orders, the markdown ledgers, research and (later) ad/traffic exports into one analytics schema, then shows it on four dashboards.

| Path | What |
|---|---|
| `migrations/` | Plain SQL, 0002–0006 (0001 is the waitlist agent's). Details: `SCHEMA.md` |
| `src/importer/` | Loads `experiments/`, `learnings/`, `decisions/` and `research/inspiration/*.md` into tables, idempotently |
| `src/seed-sample.ts` | Clearly labelled SAMPLE data so the dashboards can be previewed |
| `dashboards/` | Metabase (open source) via docker-compose, dashboards as code, phone screenshots, `DASHBOARDS.md` (every card's SQL and formula) |
| `privacy.md` | No personal data; ≥ 10 records before anything leaves; retention; UK GDPR notes |
| `api/benchmarks.openapi.yaml` | Design-only draft of the future paid benchmarks API |
| `design/subscriptions.sql` | Design-only table for the Ritual store's subscriptions |

## Run it locally (Node ≥ 22.22, Docker; on the owner's Mac, OrbStack)
```bash
cd data
npm install
npm run db:up            # Postgres 17 on localhost:5434 (works with docker compose or docker-compose)
npm run migrate          # applies migrations/*.sql, then builds the guarded views
npm run import           # ledgers + research (reads origin/agent/research if research/ isn't merged yet)
npm run seed:sample      # optional: SAMPLE data so the dashboards have something to show
npm run dashboards:up    # + Metabase on http://localhost:3030 (first start takes ~1 min)
npm run dashboards:sync  # creates/updates the 4 dashboards; prints their URLs
npm run dashboards:screenshots   # phone-width PNGs into dashboards/screenshots/ (needs: npx playwright install chromium)
npm run seed:clear       # delete every sample row before trusting any number
```
The first `dashboards:sync` sets up Metabase with a random local admin password, saved in `dashboards/.metabase-local.json` (git-ignored). Metabase reads the database through a read-only login (`metabase_local`, member of `analytics_reader`).

Against Supabase: put the connection string in `data/.env` as `DATABASE_URL` (never in git), then `npm run migrate` and `npm run import`. After Medusa (A1), the dice roll (A2) or the waitlist (A4) migrate into the same database, run `npm run views:refresh`: it prints `real` or `stub` for each source view.

## Tests
```bash
npm test          # parser tests + database tests (each file makes and drops its own temp database)
npm run typecheck
```
Database tests need a Postgres where the user can `CREATE DATABASE`: `TEST_DATABASE_URL`, else `DATABASE_URL`, else the local docker-compose one. In CI (A6's workflow) that's the `postgres` service. They cover: migrations twice, stub views on an empty DB, real views over the Medusa 2.23.2 schema fixture (versions, drafts, cancels, channel mapping, dice and returns split), KPI formulas, repeat rate, waitlist counts, no personal-data columns, the ≥ 10 export rule and role fences, importer idempotency, and sample data on/off/clear.

## The dashboards
![Weekly scorecard](dashboards/screenshots/weekly-scorecard.png)
1. **Weekly scorecard:** revenue, orders, CVR, AOV, contribution margin after dice, dice cost, refund rate, repeat rate, by store and channel, traffic lights vs `kpi_targets`, G1/G2/G3 gate status and evidence.
2. **Growth:** waitlist sign-ups per day, waitlist total and email list size, posts and views per week, top posts vs median.
3. **Paid ads:** MER, blended CPA, spend, break-even ROAS/CPA, MER vs break-even and the G3 line, spend by platform → channel, campaigns and creatives. Empty until spend starts.
4. **Experiments:** tests by status, running tests, variant results with lift and confidence, latest learnings, proposed decisions to revisit.
Every dashboard has a Store filter (`sleep`, `studio`, `ritual`, or `all`) and a "Data status" banner that says whether sample data is on.
