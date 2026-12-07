# Automation notes (agent A9, 2026-12-07)

> Branch `agent/automation`. Owns `automation/**` and this file. How to use it: `automation/README.md`.
> Owner's brief (2026-12-06): "research and apply automating creating content and picking products and also putting them into a store waiting to be connected to payment processors, Meta, TikTok Shop etc." Coordinator update (2026-12-06): niche- and store-agnostic, bundles as a first-class product type, block invented "worth £X" values.
> Nothing here is final. The coordinator copies accepted rows into `decisions/DECISIONS.md` / `learnings/LEARNINGS.md`.

## 1. Research: how UK DTC teams automate this, and why ours is this size

| What teams use | What it is (price checked 2026-12-06 to 07) | Fit for a 20 h/week owner |
|---|---|---|
| **n8n** | Visual workflow tool, self-hostable. Cloud Starter about €20/mo (annual) or €24/mo (monthly) for 2,500 workflow runs; Pro about €50/mo for 10,000. Billed per run, not per step (n8n.io/pricing via cloudzero.com, jetadmin.io, dupple.com, checked 2026-12-06; re-verify on n8n.io) | Good later for glue (Slack approvals, Drive folders). Self-hosted n8n is free but is one more server to run |
| **Make** | Visual workflow tool. Free with 1,000 credits; Core about $9–12/mo for 10,000 credits. Moved from "operations" to "credits" in 2026 (make.com/pricing via zapier.com, emergent.sh, activepieces.com, checked 2026-12-06) | Cheap at our volume. Polling every minute burns about 43k credits a month, so schedule weekly |
| **AI-UGC pipelines on n8n** | Common template shape: form or brief → model writes scripts/prompts → **human approves in Slack/Discord** → video API → Drive → scheduled post (n8n.io workflow 18326; growwstacks.com; lowcode.agency, 2026 vendor pages) | Same shape as ours. Vendor pages say the approval queue is the usual bottleneck, which is why ours is files plus one command |
| **TikTok Shop analytics** (FastMoss, Kalodata) | FastMoss about $49–139/mo by tier; Kalodata UK Basic about $45.99/mo per its app-store listing (delzonic.com, creatify.ai, checked 2026-12-06; vendor and competitor blogs, re-verify) | Paid tool only if the free in-app TikTok Shop check (A8 owner check 1) stalls (knowledge/01 §3: no paid spy tools in Phase 0) |
| **Ad spy / product research tools** | Meta Ad Library (free), TikTok Creative Center (free), Minea / Sell The Trend style spy tools ($30–100/mo, knowledge/01 §3) | Free sources first. Their output goes into our sheet as rows |
| **AI video** (Higgsfield, Creatify, Arcads, HeyGen) | Already costed in knowledge/05 §3 | Parked (D-030). We generate prompts only |

**Why a small TypeScript CLI in the repo, not n8n or Make first:**
1. **The rules are the product.** The value is the rubric, the cost model, honest bundle maths and the compliance linter, all tested (36 tests). In n8n/Make that logic sits in nodes that are hard to test and diff.
2. **No new subscription or server.** It runs on the owner's laptop or in GitHub Actions for free. n8n/Make can call it later (one command, one exit code).
3. **Fits 20 h/week.** One weekly command, about 30 min of review: confirm judged scores, approve 5–7 content items, set `approved=true` on products.
4. **Medusa stays the source of truth (D-014, D-028).** We talk to it only through its Admin API, with a code-level rail that only creates drafts.
5. **Upgrade path:** when posting volume grows, put n8n in front for Slack approval buttons and Drive uploads, calling `npm run content:approve`. Don't rebuild the logic in nodes.

## 2. What I built (all in `automation/`)
- **Product pipeline:** a CSV/markdown sheet, seeded with A8's shortlist (curler, mask, bonnet, Overnight Hair Set bundle, scrunchies, hair ties, claw clip, set, pillowcase, Pair) plus a pillow spray as an example of a blocked product. Scores, unit economics (low/mid/high quote), break-even ROAS, max CPA and TikTok Shop contribution. Bundles: costs from the parts, inventory kits matched by option, and an honest-savings check. Ranked report: `automation/reports/products-2026-12-07.md`. The numbers match A8's `unit-economics.md`: curler £12.61 / 1.98, set £17.28 / 3.42 (tested).
- **Medusa push:** draft-only, idempotent by SKU, owner-approved rows only, store's sales channel, feed fields, kits for bundles. **Tested against a real Medusa 2.23.2** (my own instance on a separate local database, `medusa_a9`, port 9100, so nobody else's data was touched): created the curler, bonnet and Overnight Hair Set as drafts in `sleep` with `pillar:rest`. Each hair-set variant is a 3-part kit of the matching colour. A second run skipped everything. The Pair (already published) was left alone, the pillow spray was refused, and the store API shows 0 of them.
- **Content engine:** weekly brief, 18 items for 2026-W50 (3 angles × 2 hooks × TikTok / Reels / TikTok Shop), compliance linter, review queue with draft → approved → posted, optional LLM step (provider, key and model id from env only).
- **Store-agnostic:** `config/stores.json` (sleep + a studio stub). A new niche = a config entry + sheet rows.

## 3. Scheduling (for A6: A6 owns `.github`, so here is the snippet)
Weekly, Monday 07:00 UK. Offline by default; it commits the report and queue so the owner sees them in the PR/branch.
```yaml
# .github/workflows/weekly-automation.yml
name: Weekly product + content run
on:
  schedule:
    - cron: "0 7 * * 1"        # Mondays 07:00 UTC (07:00 GMT, 08:00 BST)
  workflow_dispatch: {}
permissions:
  contents: write
jobs:
  weekly:
    runs-on: ubuntu-latest
    defaults: { run: { working-directory: automation } }
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }   # ≥ 22.18
      - run: npm ci
      - run: npm test
      - run: npm run weekly
        env:
          # optional: live prices + LLM rewrites. Repo secrets, never values in the file
          MEDUSA_ADMIN_URL: ${{ secrets.MEDUSA_ADMIN_URL }}
          MEDUSA_ADMIN_API_KEY: ${{ secrets.MEDUSA_ADMIN_API_KEY }}
          LLM_PROVIDER: ${{ secrets.LLM_PROVIDER }}
          LLM_API_KEY: ${{ secrets.LLM_API_KEY }}
          LLM_MODEL: ${{ secrets.LLM_MODEL }}
      - name: Commit report and queue to a branch
        run: |
          git config user.name "weekly-automation"
          git config user.email "actions@users.noreply.github.com"
          git checkout -b automation/weekly-$(date +%G-W%V)
          git add reports content-queue
          git commit -m "Weekly product report and content queue $(date +%G-W%V)" || exit 0
          git push -u origin HEAD
```
The job never runs `products:push -- --apply`: creating drafts stays a manual, owner-triggered step.
Without Actions (owner's Mac): `crontab -e` → `0 7 * * 1 cd ~/path/to/repo/automation && npm run weekly >> ~/automation-weekly.log 2>&1`.
`npm run weekly` uses `package-lock.json` in CI (`npm ci`), which is committed.

## 4. Known gaps and assumptions
- **Judged scores** (problem, demo, demand, competition, repeat) are A8's research judgements, copied into the sheet. All are marked "needs owner confirmation".
- **FOB prices** for the mask, bonnet, scrunchies, ties and clip are unverified (A8 found no factory listing). Pouch packaging for the hair set: $0.80–1.50, assumed.
- **Bundle savings** for the Overnight Hair Set aren't allowed yet: the curler and bonnet have never been on sale. The Pair's "save £9 vs two singles (£78)" is allowed (the single pillowcase is live at £39). CTSI guidance also expects the single prices to have been charged for a reasonable period. The tool checks "on sale now"; the owner checks how long.
- **Live price book** counts only **published** products in the channel (via `/admin/products`). Before launch, the seed catalogue is the offline stand-in, and the brief says so.
- **The dice angle (A7) is skipped** while `channel.dice_roll.starts_at/ends_at` are null. It turns on automatically once the owner sets the dates (backend data file → `settings:apply`).
- **Content prompts** carry `{{LABEL_TEXT}}` / `{{PRESENTER_SHEET}}` until real photos exist (warning, not block). Video stays parked (D-030).
- **TikTok Shop channel:** pushed products go into `sleep` only. A1's seed also puts Sleep products into `sleep-tiktok-shop`; adding pushed drafts there is a one-line change once the TikTok integration exists (`config/stores.json` → `marketplace_channels`).
- **`metadata.brand`** comes from `BRAND_NAME`, default "Evenfall" (same switch as the backend).
- Not built: auto-posting to TikTok/Meta, a TikTok Shop listing sync, and editing existing products. All are deliberate (human gate).

## 5. Owner tasks (each ≤ 45 min)
1. **Read the product report** (`automation/reports/products-2026-12-07.md`, 15 min). Change any judged score you disagree with in `automation/data/candidates.csv`, then set `judged_confirmed` to yes.
2. **Approve products for drafts** (5 min): set `approved` to `true` on the rows you want in Medusa as drafts (suggested first: curler, bonnet, Overnight Hair Set). Then run `npm run products:push` and `-- --apply` against the local backend.
3. **Make a Medusa secret API key** for automation (Admin → Settings → Secret API Keys) and put it in `automation/.env` as `MEDUSA_ADMIN_API_KEY`. Never in chat or git (5 min).
4. **This week's content** (30 min): open `automation/content-queue/briefs/2026-W50-sleep.md`, approve 5–7 items, and film the two owner items (A6-H3 weighing the silk, A1-H3 label comparison).
5. **Optional LLM:** pick a provider, then add `LLM_PROVIDER`, `LLM_API_KEY` and `LLM_MODEL` to `automation/.env` (10 min).

## 6. Proposed DECISIONS rows
| ID | Date | Decision | Why | Alternatives | Revisit when | Status |
|---|---|---|---|---|---|---|
| D-0xx | 2026-12-07 | Automation is an in-repo TypeScript CLI (`automation/`), run weekly; n8n/Make only as glue later | Rules (rubric, costs, honest pricing, compliance) need tests and diffs; no new subscription or server | n8n or Make from day 1 | Posting more than ~10 items/week, or Slack approvals wanted | Proposed |
| D-0xx | 2026-12-07 | Automation may only **create draft** products in Medusa (no publish, price change, edit or delete), enforced in code; publishing stays manual | A wrong price or claim going live is the costliest automation error (DMCC fines) | Auto-publish after approval | After 3 months without a pipeline error | Proposed |
| D-0xx | 2026-12-07 | Bundles are inventory-kit products; "save £X" only against our own live single prices; no "worth £X" or RRP anywhere | CTSI pricing guidance and DMCC; kits stop overselling | Bundle with its own stock; "worth £X" gift copy | First bundle promotion | Proposed |
| D-0xx | 2026-12-07 | Content is generated weekly into a review queue; every item passes the compliance linter before approval; nothing auto-posts | Owner approval gate + rule 8 | Auto-post approved items via n8n | When posting volume makes manual upload the bottleneck | Proposed |

## 7. Proposed LEARNINGS rows
| ID | Date | Tags | Outcome | Learning | Evidence | Applies when |
|---|---|---|---|---|---|---|
| L-0xx | 2026-12-07 | `store:all` `stage:tools` | ⚠️ Gotcha | Medusa v2 secret API keys must be sent as HTTP **Basic** auth (`sk_...:` base64); a Bearer secret key is rejected. Kits: create the bundle variant with `inventory_items` = parts' inventory item ids, so parts must exist first | Medusa 2.23.2 source + live push, 2026-12-07 | Any script using the Admin API |
| L-0xx | 2026-12-07 | `store:sleep` `stage:creative` | ⚠️ Gotcha | The angle bank still holds hooks that break §2c: A5-H1 "Fixing my sleep in 30 days" and A2-H5 "give them better sleep" are blocked by the linter. Reword them in `stores/sleep/angles.md` | `npm run content:week` lint, 2026-12-07 | Using older hooks |
| L-0xx | 2026-12-07 | `store:all` `stage:tools` | ⚠️ Gotcha | Two local Medusa instances must not share Redis (event bus, workflow engine): give a second instance its own database and no `REDIS_URL` | Local test setup, 2026-12-07 | Running several agents' backends on one Mac |

## Sources (checked 2026-12-06 to 07)
n8n: cloudzero.com/blog/n8n-pricing, jetadmin.io/blog/n8n-pricing, dupple.com/learn/n8n-pricing, lowcode.agency/blog/n8n-pricing, n8n.io/pricing. Make: zapier.com/blog/make-com-pricing, emergent.sh/learn/make-pricing, activepieces.com/blog/comparing-make-com-pricing-2026-plans-and-real-costs, make.com/pricing. TikTok Shop tools: delzonic.com/blogs/fastmoss-pricing-2026, creatify.ai/blog/kalodata-pricing-plans-and-what-you-ll-actually-pay-in-2026. Approval pipelines: n8n.io/workflows/18326, sozee.ai/resources/ugc-content-workflow-automation, lowcode.agency/blog/build-ugc-collection-and-approval-workflow. Medusa API: `@medusajs/medusa` 2.23.2 validators and auth middleware (local install).
