# Automation: product pipeline + content engine

Two small command-line tools that do the repeatable weekly work and stop at a **human approval gate** before anything goes live.

| Tool | Does | Never does |
|---|---|---|
| **Product pipeline** (`npm run products:*`) | Reads a sheet of product ideas → scores them (knowledge/01 §2) → unit economics (landed cost, contribution, break-even ROAS, max CPA, TikTok Shop) → ranked report → pushes **owner-approved** rows to Medusa as **draft** products | Publish, change a price, edit or delete an existing product |
| **Content engine** (`npm run content:*`) | Weekly brief → hooks, scripts, captions, on-screen text and Higgsfield prompts per channel → review queue → compliance linter on every item | Post anything, generate video (parked, D-030), use a price that isn't on sale |

Works for **any store and niche**: store-specific settings live in `config/stores.json` (sales channel, pillar, SKU prefix, angle bank, dice on/off). Runs fully offline; Medusa and an LLM are optional.

## Set up (once, 5 min)
```bash
cd automation
npm install          # only TypeScript + Node types, for `npm run typecheck`
npm test             # 36 offline tests, no network
```
Needs Node ≥ 22.18 (runs TypeScript directly, no build step).
Optional: `cp .env.example .env` and fill in what you need (never commit `.env`).

## Weekly run (about 30 min for the owner)
```bash
npm run weekly       # = products:score + content:week
```
1. Read `reports/products-<date>.md` (ranked products) and `content-queue/briefs/<week>-sleep.md` (the brief).
2. Approve content: `npm run content:approve -- <item id>`. This re-checks compliance and prices first.
3. After posting: `npm run content:posted -- <item id> --url <link>`.

## Product pipeline

### The sheet: `data/candidates.csv`
One row per product or bundle idea. It opens in Excel, Numbers or Google Sheets. A markdown table with the same headers also works (`--sheet path/to/file.md`).

| Column | Meaning |
|---|---|
| `id`, `store`, `type` | Unique id · store id from `config/stores.json` · `single` or `bundle` |
| `title`, `handle`, `sku_code` | Product name · URL handle (lowercase-with-dashes) · 2–6 letters for the SKU (`CURL` → `SLP-CURL-CHAM`) |
| `in_catalogue`, `sold_singly` | Already in Medusa? · Sold on its own (needed for honest bundle savings) |
| `price_gbp` | Shelf price, VAT-inclusive |
| `fob_usd_low`, `fob_usd_high`, `freight_gbp`, `duty_rate` | Supplier quote range in $ · freight per unit (£) · duty override. **Bundles:** these columns are the packaging only; parts are costed from their own rows |
| `ship_gbp`, `weight_g`, `sizes`, `fragile` | Our postage cost · weight · number of sizes · fragile y/n (fulfilment score) |
| `flags` | Compliance flags: `claims-temptation`, `electrical`, `filled-bedding`, `cosmetic` ⛔, `ingestible` ⛔, `supplement` ⛔, `medical` ⛔, `counterfeit` ⛔, `bulky` |
| `options` | `Colour=Champagne\|Midnight;Pillow size=Standard\|King` |
| `components` | Bundles only: `silk-heatless-curler-set*1;silk-scrunchies*1` (row ids × quantity) |
| `material`, `subtitle`, `description`, `gtin`, `images` | Feed fields. `gtin` = `SKU=barcode\|SKU=barcode`; `images` = URLs in order (first is the main image) |
| `problem`, `demo`, `demand`, `competition`, `repeat` | **Judged** rubric scores (max 15/15/15/10/5) from research |
| `judged_confirmed` | `yes` once the owner agrees with the judged scores |
| `evidence`, `supplier`, `source`, `notes` | Where the numbers came from (dated) |
| `approved` | **`true` only when the owner wants it as a draft in Medusa** |

### Scoring
- **Computed:** gross margin (/20, linear 40% → 0 to 70% → 20, mid quote), fulfilment (/10, weight/sizes/fragile), compliance (/10, from `flags`; ⛔ flags block the product outright).
- **Judged:** problem, demo, demand, competition, repeat. The report marks them "needs owner confirmation" until `judged_confirmed` = yes.
- Verdict: ≥ 70 test · 55–69 affiliate or park · < 55 drop · ⛔ blocked.

### Unit economics (`config/economics.json`, sources dated in the file)
`landed = (FOB × FX + freight) × (1 + duty) × (1 + 20% import VAT while not VAT-registered)`, and for bundles the sum of the parts plus packaging.
Own-store contribution = price − landed − postage − fees − returns − dice (price ÷ 6, own store only). **Break-even ROAS** = price ÷ contribution. **Max CPA** = contribution. TikTok Shop contribution has no dice but takes off 9% commission, a 15% creator cut and the self-ship fee. `VAT_REGISTERED=true` switches the VAT treatment.

### Bundles and kits
- A bundle's variants become **inventory kits** in Medusa (like the Pillowcase Pair): a Champagne Overnight Hair Set takes 1 Champagne curler, 1 Champagne scrunchie pack and 1 Champagne bonnet from stock.
- **Honest savings only:** "save £X" is allowed only against our **own** single prices, when every part is on sale on its own at that price in Medusa. The report prints the one allowed wording. No "worth £X", RRP or invented values.

### Pushing to Medusa
```bash
npm run products:push                 # dry run: what would be created (approved rows only)
npm run products:push -- --apply      # create them as DRAFT products
```
Needs `MEDUSA_ADMIN_URL` plus `MEDUSA_ADMIN_API_KEY` (a secret key from Admin → Settings → Secret API Keys) or `MEDUSA_ADMIN_EMAIL` + `MEDUSA_ADMIN_PASSWORD`.
- Creates **draft** products in the store's sales channel, with: SKUs, options, a GTIN slot (`ean`), brand, material, condition, weight, ordered images, pillar tag, shipping profile, and copy from `content/products/<handle>.md` when it exists.
- **Idempotent by SKU:** if all of a row's SKUs exist, it's skipped; if only some exist, it stops with an error. Existing products are never changed.
- The client has a hard safety rail (`src/lib/medusa.ts`): only `GET` requests and `POST /admin/products` with `status: "draft"`. Publishing, price changes and deletes are refused in code.
- Publishing stays manual in Medusa Admin, after real photos, the OEKO-TEX number and stock are in.

## Content engine
```bash
npm run content:week                       # brief + items + lint for this week
npm run content:lint                       # re-check drafts after editing them
npm run content:approve -- <id>            # re-lints (with live Medusa prices if configured), then approves
npm run content:posted -- <id> --url <link>
```
Options: `--store <id>`, `--date YYYY-MM-DD`, `--live` (Medusa prices), `--force` (regenerate untouched drafts).
- **Brief** (`content-queue/briefs/`): this week's angles (evergreen + seasonal windows from `config/stores.json`), hooks rotated weekly, the only prices and offers content may use, LEARNINGS rules, A8's formats, product focus from the latest product report.
- **Items** (`content-queue/<week>/<id>.md`, one file each, `status: draft | approved | posted`): hook, beat-by-beat script, on-screen text (price/offer added in the editor), caption and a Higgsfield prompt from `knowledge/05-creative-content/higgsfield-video-ads.md`. First-person hooks go to the owner (real person, real test); explainers to a labelled AI presenter; TikTok Shop to hands-only demos.
- Approved and posted items are never overwritten.

### Compliance linter (blocks approval)
| Rule | Blocks |
|---|---|
| Health and outcome claims | Sleep, skin, hair, health or longevity outcomes ("better sleep", "frizz", "anti-ageing", "eases anxiety") (§2c) |
| Reference prices | "Was £", strike-through, RRP, "% off", **"worth £X" / "usually £X" / "save £X"** unless it's the real bundle maths against our own live single prices |
| Pressure | Countdowns, "last chance", "ends tonight", stock scarcity |
| Superlatives | "#1", "best-selling", "most chosen", "the best" without `claim_evidence` (then it's a warning) |
| AI presenters | Speaking as a customer ("I bought", "my hair looks…"), or no AI label |
| Dice promotion | Not on TikTok Shop (D-031), never without "1 in 6", never before the terms have dates, never "free silk" |
| Prices and offers | Any £ figure that isn't a live price, delivery fee, threshold, offer or sourced figure; wrong free-delivery threshold; products not on sale yet |
| Video prompts | Any price, offer or CTA in the prompt (they go in the editor) |
| Placeholders | Unfilled `{{...}}` / `[cut-off date]` in published text (in prompts it's a warning) |
| Gifted creators | No #ad |

### Optional LLM step
Set `LLM_PROVIDER` (`anthropic` or `openai-compatible`), `LLM_API_KEY` and `LLM_MODEL` in `.env`. The model id comes only from your env. The model rewrites hook, script and caption; every rewrite is linted again, and one that adds a blocking issue is thrown away. With no key, templates are used.

## Adding a new store or niche
1. Add an entry to `config/stores.json` (copy `sleep`): sales channel name, pillar, SKU prefix, dice on/off, angle bank file, seasonal windows, channels.
2. Create the sales channel in Medusa (backend agent / Admin).
3. Add rows with `store=<id>` to the sheet. Bundles must use parts from the same store.

## Files
`src/products/` (sheet, economics, score, variants and kits, report, push) · `src/content/` (sources, week, templates, lint, queue, engine, llm) · `src/lib/` (config, CSV, price book, Medusa client) · `test/` · `reports/` (generated) · `content-queue/` (review queue).
