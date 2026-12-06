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

### Ask the owner (plain English) · updated 2026-12-06 for Hetzner (D-032)
> **Hosting will still cost about £44 a month at launch, not £40.** The Hetzner server costs about the same as Railway would have (≈ £9.40), but it's a fixed price with room for staging and dashboards. The two big costs are Vercel (≈ £15, because its free plan doesn't allow shops) and Supabase (≈ £19, the only way to get automatic database backups).
> Which do you want?
> 1. **Keep it at about £44/month** (recommended). Shop pages on Vercel stay fast in the UK and stay up even if our server has a problem; the database is backed up by Supabase.
> 2. **Stay under £40: move the two websites onto the Hetzner server too**, about £29/month. Slightly slower for UK shoppers, more for the one server to carry, a bit more upkeep.
> 3. **Cheapest, about £15/month: everything on Hetzner**, database included. Not recommended: you'd be responsible for database backups and restores, and the database is the asset you're building.
>
> Second question: your OrbStack trial ends about 4 January. **Switch to Colima (free)** (recommended, `OWNER-SETUP.md` step 1, 20 min), or pay OrbStack £6/month?

### Proposed entries (for the coordinator)
- **Decision (Proposed, superseded by the D-032 section below)**: Launch hosting at ≈ £44/month (Vercel Pro $20 for both Next.js apps + Supabase Pro $25 + Railway Hobby ≈ $12 usage), no always-on staging backend until first sales; staging DB is a Supabase Free project in a separate org. Why: Vercel Hobby bans commercial use; backups need Supabase Pro. Alternatives: Next.js apps on Railway (≈ £37), Supabase Free + own backups (≈ £25). Revisit: monthly bill > £60, or after 1 week of real Railway usage. **Needs owner answer.**
- **Decision (Proposed)**: Redis self-hosted (now in Coolify on Hetzner), not Upstash. Why: Medusa's job queue would use Upstash's 500K free commands/month in days; Railway Redis is billed by RAM (cents). Revisit: if Redis RAM > 256 MB.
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


## 2026-12-06 · Hetzner from day 1 (D-032), Metabase, Compose fix
### What changed
- **Railway config removed.** Backend plan is now one Hetzner **CX33** (4 vCPU, 8 GB, Nuremberg, €8.99 + €1.80 backups + €0.50 IPv4 ≈ £9.42/mo) running **Coolify** (free, Apache-2.0). Coolify runs medusa-server, medusa-worker, Redis, a staging copy and Metabase.
- `infra/HETZNER.md`: the layout, how each Railway extra is replaced (HTTPS, GitHub deploys, restarts, rollback, backups, security updates, firewall, SSH keys, monitoring), a recovery table and the **monthly upkeep checklist (≤ 1 h)**.
- `infra/hetzner/cloud-init.yaml`: SSH keys only, daily security updates with a 04:30 reboot only when needed, fail2ban, 2 GB swap, then the official Coolify installer.
- `infra/docker/medusa.Dockerfile`: one image for server and worker (build context = repo root). CI builds it whenever the backend changes.
- `.github/workflows/uptime.yml`: checks `UPTIME_URLS` every 10 min from outside the server, so you get an email even if the whole server is down.
- **Regions:** Supabase moves to **Central EU (Frankfurt)** and Vercel functions to **`fra1`**, both next to the Nuremberg server. London would add ≈ 15–20 ms to every database query.
- **UK GDPR:** all hosting is in the EEA, which UK law treats as adequate (ICO, checked 2026-12-06). Sign the Hetzner DPA (tick-box in the account).
- **Recommendations** (`COSTS.md` §4): keep **Supabase** for the database (managed backups, restores and support; ≈ £14/mo more than self-hosting) and keep **Vercel** for the storefront (London edge, per-PR previews, pages stay up if the server is down).
- **Metabase** (`infra/METABASE.md`): open-source edition on the same server, memory-capped (1 GB heap, 1.5 GB limit), at `metrics.<domain>`. It reads Supabase through the **`metabase_reader`** role: read-only, `analytics` schema only, 30 s query limit. Move it to a CX23 (≈ £6.41/mo) if memory stays above 80%.
- **Local Docker:** recommend **Colima** (MIT, free for business) over OrbStack Pro ($8/user/mo; Free is personal use only, trial ends ≈ 2027-01-04). Docker Desktop is also free for us (< 250 staff and < $10M revenue).
- **`docker compose` vs `docker-compose`:** `infra/scripts/compose.sh` runs whichever exists. CI validates `store/docker-compose.yml` through it. `OWNER-SETUP.md` step 1 also registers Homebrew's Compose plugin, so `docker compose` works on the Mac.
- Dependabot now also updates the Dockerfile's Node base image, staying on Node 22.

### What's left (needs others)
- **A1 (backend):** keep `npm run build` producing `.medusa/server`, commit `package-lock.json`, and read `MEDUSA_WORKER_MODE` / `DISABLE_MEDUSA_ADMIN`. Use `bash infra/scripts/compose.sh` in the README (instead of `docker compose`) so it works on the owner's Mac.
- **A5 (data):** add the `metabase_reader` role migration exactly as in `infra/METABASE.md` §3 (no password in git). Dashboards target Metabase OSS.
- **Coordinator:** copy `infra/docker/.dockerignore.example` to the repo root as `.dockerignore`. Copy the Vercel configs into the app folders (now `fra1`). Update D-016's Railway wording via D-032.
- **Content agent:** privacy notice processors: add Hetzner Online GmbH (Germany), remove Railway.
- Not verified on a real server yet: the Dockerfile builds only once A1's backend exists (CI will build it on that PR), and the Coolify set-up hasn't been run end to end.

### Owner tasks (updated)
- `OWNER-SETUP.md` step 1 (Colima swap, 20 min), step 2 (Supabase staging in **Frankfurt**), step 3 (Hetzner account, DPA, SSH key; 25 min), steps 4–6 as before.
- Launch week: step 7 (Supabase Pro, Frankfurt), step 8 (Hetzner server + Coolify, 45 min).
- Monthly: `HETZNER.md` §5 checklist.

### Proposed entries (for the coordinator)
- **Decision (Proposed):** D-032 split. Backend (server, worker, Redis, staging, Metabase) on one Hetzner CX33 in Nuremberg managed by self-hosted Coolify. Database stays on Supabase Pro, moved to **Frankfurt**. Storefront and waitlist stay on Vercel, functions in **fra1**. ≈ £44/mo. Revisit: upkeep > 1 h/month, server memory > 80% for a month, or any outage.
- **Decision (Proposed):** Colima replaces OrbStack for local Docker (MIT, free for business). Alternative: OrbStack Pro $8/user/mo. Revisit: if Colima causes friction twice.
- **Decision (Proposed):** Metabase OSS on the same server with a read-only `metabase_reader` role limited to `analytics`. Revisit: memory pressure (then a CX23, ≈ £6.41/mo).
- **Learning (candidate):** on Homebrew + Colima Macs, `docker compose` isn't available until the plugin folder is registered. Scripts and docs should use a wrapper that falls back to `docker-compose`.
