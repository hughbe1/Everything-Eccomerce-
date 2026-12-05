# Infra notes (`agent/infra`, A6)

## 2026-12-05 · CI, deploy config, costs, owner setup

### What was built
- **CI** (`.github/workflows/ci.yml`): one workflow covering `store/storefront`, `store/waitlist`, `store/backend` and `data/`.
  - Path filters on PRs (`dorny/paths-filter@v4`); on push to the base branch or a manual run, everything runs.
  - Every job passes with a "skipped" note when its folder doesn't exist yet.
  - Node apps: `npm ci`, then `lint`, `typecheck`, `test`, `build`, each only if the app defines that script (shared in `.github/actions/node-app` + `.github/scripts/node-checks.sh`). Node 22.x latest, with a hard check that it's ≥ 22.22.
  - Backend: throwaway Postgres 17 + Redis 7 service containers; also runs `test:unit`, `test:integration:modules`, `test:integration:http` if defined.
  - Data: applies `data/migrations/*.sql` in order to a blank Postgres (Supabase roles `anon`, `authenticated`, `service_role` pre-created), plus Node or Python checks if present.
  - `actionlint` job when `.github/**` changes. A final **"CI passed"** job is the single check to require in branch protection.
- **Dependabot** (`.github/dependabot.yml`): npm for all four app folders + `data/*`, and GitHub Actions. Weekly (Monday 07:00 London), grouped (`@medusajs/*` together, Next/React together, other minor/patch together) to keep PR count low.
- **Railway config-as-code**: `infra/railway/medusa-server.json` (build, `medusa db:migrate` as pre-deploy, `/health` check, staging sleeps when idle) and `infra/railway/medusa-worker.json`. Both validated against Railway's published schema.
- **Vercel config**: `infra/vercel/storefront.vercel.json` and `waitlist.vercel.json` (London functions `lhr1`, skip builds when the app didn't change, basic security headers). Validated against Vercel's schema.
- **Docs**: `infra/COSTS.md`, `infra/OWNER-SETUP.md`, `infra/ENV.md`, `infra/DOMAIN.md` (blocked on brand name), `infra/README.md`.

### How to test
- Locally: `bash .github/scripts/node-checks.sh store/storefront` (on a branch with the storefront). Ran it against `origin/agent/checkout`: install, lint, typecheck and build pass; no `test` script yet (reported as a notice).
- `actionlint` 1.7.12 passes on all workflows locally.
- On this PR, the app jobs skip (folders not in this branch) and "CI passed" goes green. After merge, PRs #1–#3 get the storefront job.

### What's left (needs other agents or the coordinator)
1. **Copy the Vercel configs into the apps** (outside my paths): `infra/vercel/storefront.vercel.json` → `store/storefront/vercel.json` (A3/storefront owner), `infra/vercel/waitlist.vercel.json` → `store/waitlist/vercel.json` (A4). Vercel only reads `vercel.json` from the project's root directory.
2. **A1 (backend) must**: read `MEDUSA_WORKER_MODE` (`shared` | `server` | `worker`) and `DISABLE_MEDUSA_ADMIN` in `medusa-config.ts`; set `engines.node` to `>=22.22` in `store/backend/package.json`; use `npm` with a committed `package-lock.json`; keep `npm run build` producing `.medusa/server` (Railway config depends on it). Use the env names in `infra/ENV.md` §3 or tell me the differences.
3. **A4 (waitlist)**: confirm env names in `infra/ENV.md` §2 match `store/waitlist/.env.example`; migration `0001_waitlist.sql` must apply to plain Postgres with Supabase's roles (CI checks this).
4. **Storefront**: add a `test` script when there are tests (CI will pick it up automatically). Free-delivery threshold mismatch (£35 vs £50) is already flagged in `handover/notes/checkout.md`.
5. Branch protection on `claude/affectionate-sagan-4fbj8v`: require the **"CI passed"** check (owner or coordinator, GitHub settings).
6. Re-check Railway RAM/CPU estimates in `COSTS.md` after one week of real traffic.
7. Not done on purpose: no nightly off-site backup workflow. Only needed if the owner picks Option A (Supabase Free) below.

### Owner tasks
- **F1-06**: follow `infra/OWNER-SETUP.md` steps 1–5 (≈ 2 h total, in ≤ 45-minute sittings).
- **Stripe test key**: `infra/OWNER-SETUP.md` step 6 (35 min). Key is pasted only into Vercel.
- **Launch week**: steps 7–8 (Supabase Pro production project, Railway services).
- **After the brand name**: `infra/DOMAIN.md` (2 × 45 min).
- **Answer the question below.**

### Ask the owner (plain English)
> **Hosting will cost about £44 a month at launch, not £40.** Two things can't be free: Vercel's free plan doesn't allow shops (£15/month for the plan that does), and database backups need Supabase's paid plan (£19/month). Railway for the shop's engine is about £9/month.
> Which do you want?
> 1. **Keep the plan, about £44/month** (recommended). It's under the £60 point where we said we'd rethink, and it needs no extra build work. During the waitlist weeks it's only about £15/month.
> 2. **Stay under £40: move the two websites from Vercel to Railway**, about £37/month. Same features for shoppers, a bit more setup, one less account.
> 3. **Cheapest, about £25/month: free database with our own nightly backup.** Not recommended: no support, smaller limits, and the database is the asset we're building.
>
> Also: an always-on test copy of the backend adds about £5/month. Recommended: don't run one until there are paying customers.

### Proposed entries (for the coordinator)
- **Decision (Proposed)**: Launch hosting at ≈ £44/month (Vercel Pro $20 for both Next.js apps + Supabase Pro $25 + Railway Hobby ≈ $12 usage), no always-on staging backend until first sales; staging DB is a Supabase Free project in a separate org. Why: Vercel Hobby bans commercial use; backups need Supabase Pro. Alternatives: Next.js apps on Railway (≈ £37), Supabase Free + own backups (≈ £25). Revisit: monthly bill > £60, or after 1 week of real Railway usage. **Needs owner answer.**
- **Decision (Proposed)**: Redis on Railway, not Upstash. Why: Medusa's job queue would use Upstash's 500K free commands/month in days; Railway Redis is billed by RAM (cents). Revisit: if Redis RAM > 256 MB.
- **Decision (Proposed)**: CI requires one check, "CI passed"; app jobs run only if their folder changed and skip when the folder is missing.
- **Learning (candidate, not yet a test result)**: Vercel's Hobby plan can't host any commercial site, including a waitlist page; budget Vercel Pro from day one for every store. Source: https://vercel.com/legal/terms §4, checked 2026-12-05.

## 2026-12-05 · Sales channels (D-028): Meta and TikTok Shop
### What was added
- `infra/OWNER-SETUP.md` steps 9–12 (marked "not yet"): Meta Business portfolio, pixel and Conversions API token; Meta Shop + catalogue feed; TikTok Business Center, pixel and Events API token; TikTok Shop Seller Center (corporate seller). Each step is 45 minutes or less, and tokens are pasted straight into Railway or Vercel.
- `infra/COSTS.md` §6: UK fees and requirements, dated and sourced.
  - **Meta:** checkout on our website (Meta developer docs), so no Meta selling fee is expected. Business portfolio and Commerce Manager: no fee found.
  - **TikTok Shop:** TikTok's own UK seller pages don't load for an automated read, so the figures (about **9% referral fee**, UK Ltd + UK business bank + UK stock) come from **third-party guides**, clearly labelled. Step 12 tells the owner to screenshot the official fee page at sign-up.
- `infra/ENV.md` §3b: names only.
  - Storefront: `NEXT_PUBLIC_META_PIXEL_ID`, `NEXT_PUBLIC_TIKTOK_PIXEL_ID`.
  - Backend, Meta: `META_PIXEL_ID`, `META_CAPI_ACCESS_TOKEN`, `META_TEST_EVENT_CODE`, `META_CATALOG_ID`, `META_CATALOG_ACCESS_TOKEN`.
  - Backend, TikTok: `TIKTOK_PIXEL_ID`, `TIKTOK_EVENTS_API_ACCESS_TOKEN`, `TIKTOK_TEST_EVENT_CODE`, `TIKTOK_SHOP_APP_KEY`, `TIKTOK_SHOP_APP_SECRET`, `TIKTOK_SHOP_ACCESS_TOKEN`, `TIKTOK_SHOP_REFRESH_TOKEN`, `TIKTOK_SHOP_CIPHER`.

### Proposed (for the coordinator)
- **Decision (Proposed):** send server-side conversion events (Meta Conversions API, TikTok Events API) from the Medusa worker on `order.placed`, sharing an `event_id` with the browser pixel for de-duplication. Browser pixels load only after marketing consent. Staging uses test event codes only.
- **To verify at sign-up:** TikTok Shop UK commission rate for home/bedding, whether it's charged on shipping too, and any payment-processing fee. Also confirm Meta's UK selling-fee page shows no fee for website checkout. Then replace the third-party rows in `COSTS.md` §6.
- Pricing knock-on for the coordinator/optimiser: a £59 set sold on TikTok Shop pays about £5.31 (9%) in commission before any creator-affiliate commission. Worth checking that margins hold before adding TikTok-only offers.
