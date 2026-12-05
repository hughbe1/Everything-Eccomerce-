# Backend notes (agent A1, 2026-12-05; updated for D-022 to D-031 the same day)

> Branch `agent/backend`. Owns `store/backend/**` and `store/docker-compose.yml`. Run instructions: `store/backend/README.md`.
> Nothing here is final. The coordinator copies accepted rows into `decisions/DECISIONS.md` / `learnings/LEARNINGS.md`.

## 1. What I built
- **Medusa 2.23.2** backend in `store/backend` (official starter, pinned), Node ≥ 22.22, plus `store/docker-compose.yml` (Postgres 16, Redis 7).
- **One command** after `docker compose up -d`: `npm run local` (makes `.env` with random secrets, migrates, seeds, creates the admin user, starts server + admin on :9000).
- **Multi-store** (T3-HANDOVER/04 §3): sales channels `sleep` (on), `studio`, `ritual` (off), plus **`sleep-tiktok-shop`** (off, D-028): every Sleep product is in it, it's linked to the UK stock location, and its metadata is `{store, pillar, source: tiktok_shop}` with **no dice settings** (D-031, accepted: dice roll on the own store only). `settings:apply` removes any old `dice_roll` key from marketplace channels. Meta needs no channel because its checkout is on our site, so those orders land in `sleep`. Tags `pillar:rest|movement|ritual`. Only Sleep products seeded. B2B customer group "B2B: studios" + draft price list "Studio trade prices (stub)" with no prices.
- **Region "United Kingdom"**: GB (incl. Northern Ireland), Jersey, Guernsey and Isle of Man (D-026). GBP, prices VAT-inclusive, one tax region per country at **0%**. One switch: `VAT_REGISTERED` + `npm run settings:apply`. When registered: GB and IM 20%, JE and GG 0% (outside the UK VAT area, exports; gov.uk VAT Notice 703, checked 2026-12-05; accountant to confirm).
- **Channel settings** (in the `sleep` sales channel's metadata, from the data file's `channel` block): `launch_date` 2027-01-05 (D-025); `dice_roll` {enabled: true, starts_at: null, ends_at: null}, so the dates stay open until the owner sets them. A2 reads these per channel.
- **Catalogue from one file** `store/backend/data/sleep-products.json`: Silk Sleep Set £59, Silk Pillowcase £39, **Silk Pillowcase Pair £69**, Contoured Eye Mask £24, Silk Scrunchies £15 (prices from `stores/sleep/products.md` 2026-12-04 and D-024). Handles, option titles ("Colour", "Pillow size") and values match the storefront mock catalog (PR #1). Each variant carries `metadata.storefront_id` = the mock catalog variant id.
- **Colours (D-023):** the set launches in Champagne, Midnight, Mist and Oat × Standard/King (8 variants). Pillowcase and Pair also get all 4 so the add-on and the Pair can match any set colour (my assumption, see §4). Mask and scrunchies stay at Champagne/Midnight (a per-product `only` list in the data file).
- **Offers (D-024):**
  - **Pillowcase Pair £69** = its own product whose variants are **inventory kits**: each Pair takes 2 of the matching single pillowcase from stock, so the two can't oversell each other.
  - **Second pillowcase £29** = an **automatic promotion** `SLEEP-ADDON-PILLOWCASE` (buy 1 set, get 1 pillowcase £10 off, once per set), limited to the `sleep` channel. Shelf prices don't change. Price and on/off live in the data file's `offers` and are pushed with `npm run settings:apply`.
  - **Not seeded:** £110 two-set and £79 Complete Set (later tests).
- **Delivery (D-022, D-026):** Royal Mail Tracked 48, one shipping option per zone: UK (GB + NI), Jersey, Guernsey, Isle of Man. Each has its own placeholder rate (all £3.95 for now) and is free when the items total ≥ **£35**. Rates and the threshold live in the data file; `npm run settings:apply` pushes them to a live database.
- **Feed-ready products (D-028):** every variant has a stable SKU (`SLP-SET-MIST-KING`), Colour and Pillow size are real options, and the GTIN goes in `variant.ean` (from `gtins` in the data file). Brand comes from `BRAND_NAME`, condition is `metadata.condition` "new", and products have `material`. `images` is an ordered list (first = main) that becomes Medusa's images + thumbnail. Origin country and HS code are placeholders. `src/lib/feed.ts` maps a product to Meta catalogue fields and lists what's missing; a test runs it over the seeded catalogue (only images and GTINs are missing today).
- **Badge (D-027):** `badge: "Most chosen"` on the set, saved to `product.metadata.badge`. ⚠️ The compliance check is still pending (see §4).
- **Stripe** (official module) from env, **test keys only**: a live key throws at boot unless `STRIPE_ALLOW_LIVE=true`. No PayPal (A2).
- **Brand token** `BRAND_NAME` (default "Evenfall") in `src/lib/settings.ts`, overridable by env.
- **Tests (all passing locally):** `npm run build`, `npm run typecheck`, 10 unit tests, 9 integration tests: seed; £59 set (free delivery, 0% VAT); £24 mask (£3.95 delivery); threshold £35 → £50 → £35; set + pillowcase = £88; set + 2 pillowcases = £127; 2 sets + 2 pillowcases = £176; pillowcase alone = £39; Pair £69 reserves 2 single pillowcases. Delivery-area tests: Jersey, Guernsey and Isle of Man (£3.95 under £35, free from £35, order places); Belfast BT postcode uses the UK zone; changing only the Jersey rate leaves GB unchanged. Multi-channel tests: the TikTok Shop channel is set up correctly, and every seeded variant maps to a feed item. Now 16 unit and 17 integration tests. One more test runs a real Stripe test-card checkout when `STRIPE_API_KEY=sk_test_...` is exported. It is skipped without a key and **has not been run yet**.

## 2. How to run
See `store/backend/README.md`. Short version:
```bash
cd store && docker compose up -d && cd backend && npm install && npm run local
```
Admin: http://localhost:9000/app (login in `store/backend/.env`). Storefront key: `npm run keys`.

## 3. Offers: how they're built and why
Both launch offers keep **stock on the real silk items**, keep the **shelf price at the everyday price** (no "was" prices), and only run on the `sleep` channel.

| Offer | Built as | Why |
|---|---|---|
| **Pillowcase Pair £69** (two cases, one colour) | Product `silk-pillowcase-pair`, variants Colour × Pillow size, each an **inventory kit** (`required_quantity: 2` of the matching pillowcase) | It's a real SKU: own page, Google Merchant feed entry and analytics row. Kits share stock with single pillowcases. The variant enforces "one colour". |
| **Add a second pillowcase £29** | **Automatic buy-get promotion**: buy 1 Silk Sleep Set (any variant), 1 Silk Pillowcase gets £10 off, repeated per set (up to 10 per order) | The price is enforced on the server, so the £29 only exists with a set. A separate £29 product could be bought alone and would undercut the £39 case. The storefront adds the normal pillowcase to the cart; the discount appears as a cart adjustment. |

**Later tests, when approved:** the £110 two-set would be a buy-get promotion (buy 2 sets, £4 off each), so customers can mix colours and sizes without 64 bundle variants. The £79 Complete Set needs its contents defined first.

## 3b. TikTok Shop orders: how they'd come into Medusa (design, not built)
TikTok Shop runs its own checkout, so Medusa never sees a cart. The import job turns each paid TikTok order into a normal Medusa order in `sleep-tiktok-shop`:
1. **Trigger:** TikTok Shop order webhook (order status change) to `/hooks/tiktok-shop`, plus a Medusa scheduled job every ~15 min that pulls orders updated since the last run (catches missed webhooks).
2. **Map lines:** TikTok `seller_sku` = our variant SKU (that's why SKUs are stable). Unknown SKU → order held and owner alerted, never guessed.
3. **Create the order** with Medusa's order workflow: `sales_channel_id` = sleep-tiktok-shop, TikTok's prices and discounts as paid, the customer's address, and `metadata.external_order_id` = TikTok order id. That id is unique, so a re-run never double-imports.
4. **Payment:** marked paid outside Medusa (TikTok collects and pays out). No Stripe, and no dice roll (D-031: the channel has no dice settings; A2 treats a missing `dice_roll` key as off).
5. **Stock:** inventory is reserved at the shared UK location as for any order, and stock levels are pushed back to TikTok on each change, so the two stores can't oversell.
6. **Fulfilment:** tracking number pushed to TikTok when we ship (TikTok's shipping rules apply). Returns and refunds start in TikTok and are mirrored into Medusa as returns/refunds.
7. **Turn on:** set `sleep-tiktok-shop` active once the import works.

## 4. What's left / known gaps
- **Not built (D-028), left for later:**
  - TikTok Shop app + API credentials, the order import above, stock sync, listing sync (products → TikTok listings), fulfilment/tracking push.
  - Meta catalogue feed: a feed endpoint (e.g. `/feeds/meta.csv`) or a Catalog Batch API sync built on `src/lib/feed.ts`, plus `google_product_category`.
  - Meta Pixel + Conversions API events (A3/A5) and UTM tagging so Meta-driven orders can be told apart inside `sleep`.
- **Feed gaps:** no product images yet (Meta and TikTok require them); no GTINs (optional for own-brand goods if brand + MPN are sent, but TikTok and Meta rank listings with GTINs better); origin country and HS code come from the supplier.
- **Assumption to confirm:** D-023 names the set only. I gave the single pillowcase and the Pair all 4 colours too, so a Mist or Oat set buyer can take the £29 add-on in a matching colour. Mask and scrunchies stay at 2. Each is one line in the data file.
- **Still open, kept as config:** dice-roll dates (`channel.dice_roll.starts_at/ends_at` = null).
- **Island delivery (D-026):** rates are placeholders (£3.95). Jersey and Guernsey parcels need a customs declaration (CN22) and the buyer may pay Jersey GST on import. The Isle of Man is inside the UK VAT area and needs no declaration. Royal Mail surcharges for the islands still need checking.
- **Northern Ireland** is part of country code GB in Medusa, so it shares the UK zone and rate. A separate NI rate would need a postcode (BT) zone, and the UK zone would then have to exclude BT so NI shoppers don't see two options. I didn't build that because no different rate was asked for.
- **⚠️ "Most chosen" (D-027):** kept per the owner, but with no sales it's an unsupported factual claim (DMCC). It's one value in the data file (`badge`); set it to null or reword it (e.g. "Our pick") before launch unless order data backs it.
- **Placeholders, to replace with real numbers:** product weights (`weight_g`) and opening stock (6 per set/pillowcase variant, i.e. 48 sets across 8 variants to fit the ~50-set batch, and 20 per mask/scrunchie variant) are estimates, not supplier data. Stock location address is blank.
- **Add-on limit:** max 10 discounted pillowcases per order, one per set.
- **Scrunchies options:** I gave the 3-pack a "Colour" option (Champagne / Midnight) like the mask. If the pack is mixed colours, it becomes a single variant.
- **Medusa creates its own "Default Sales Channel" and "Default Publishable API Key"** on migration. I left them alone; the storefront must use the "Evenfall storefront (sleep)" key (`npm run keys`). Deleting the defaults is safe later.
- **Stripe capture:** set to `capture: true` (take the money at checkout) so the dice-roll refund can run straight away. A2 should confirm this fits the dice-roll flow.
- **Stripe webhook** endpoint is wired by the module (`/hooks/payment/stripe_stripe`) but needs a webhook secret from the Stripe dashboard (A2/A6).
- **Production:** Redis modules (event bus, workflow engine, locking) switch on when `REDIS_URL` is set; tests run in-memory and need Postgres only. File storage (Supabase/R2) and email notifications are not configured yet. Product images are not seeded (no real photos yet).
- **Local Docker on this Mac:** OrbStack started from the command line; the `docker compose` sub-command wasn't linked, so I used `docker-compose` (both work; `db:reset` tries both).

## 5. Owner tasks (each ≤ 45 min)
1. **Colours beyond the set:** OK for the single pillowcase and the Pair to come in all 4 colours (so add-ons match)? Should the mask and scrunchies stay at Champagne/Midnight? (5 min)
2. **Scrunchies:** one colour per pack or a mixed pack? (5 min)
3. **Island delivery rates:** check Royal Mail Tracked 48 prices to Jersey, Guernsey and the Isle of Man, and the CN22 process (30 min).
4. **Dice-roll dates:** when should the roll start and end? (5 min)
5. **"Most chosen":** reword it or back it with data before 5 Jan (5 min).
6. **Opening stock per colour/size** once supplier quotes land (placeholder: 6 per set variant). (15 min)
7. **Barcodes:** buy GS1 UK barcodes (GTINs) for each SKU, or launch without them (brand + SKU instead). Check the GS1 UK price first. (20 min)
8. **From the supplier:** country of origin and HS code for each product (ask with the sample order). (10 min)
9. **When ready for payments:** create a Stripe account, copy the **test** secret key (`sk_test_...`) into `store/backend/.env` as `STRIPE_API_KEY`. Do not paste it in chat or git. (20 min)

## 6. Proposed DECISIONS rows
| ID | Date | Decision | Why | Alternatives | Revisit when | Status |
|---|---|---|---|---|---|---|
| D-0xx | 2026-12-05 | Offer mechanics: the £29 add-on is an automatic Medusa **promotion** (once per set, sleep channel only); the Pillowcase Pair £69 is a **product with inventory kits** | The promotion keeps shelf prices honest and the £29 tied to a set; the Pair is a real SKU that needs its own page and feed entry, and kits stop overselling | Separate £29 product; Pair with its own stock | After the offers' first 100 orders | **Proposed** (implements D-024) |
| D-0xx | 2026-12-05 | The single pillowcase and the Pair launch in the same 4 colours as the set; mask and scrunchies in 2 | Add-on and Pair must match any set colour | Pillowcase in 2 colours only (Mist/Oat set buyers can't match) | Sample/MOQ quotes | **Proposed: owner to confirm** (extends D-023) |
| D-0xx | 2026-12-05 | TikTok Shop orders are imported into Medusa as orders in their own `sleep-tiktok-shop` channel, matched by SKU, with the TikTok order id as the idempotency key; Meta orders need no channel | Medusa stays the source of truth (D-028); one channel per selling surface keeps reports and the dice roll (D-031) separate | Put TikTok orders in `sleep` with a tag; a third-party connector app | When the TikTok Shop seller account is approved | **Proposed** |
| D-0xx | 2026-12-05 | Stripe captures at checkout (`capture: true`) | The dice-roll refund needs captured money; no manual capture step for the owner | Authorise, capture on dispatch | If chargebacks or cancelled-before-dispatch refunds become common | **Proposed: A2 to confirm** |

## 7. Proposed LEARNINGS rows
| ID | Date | Tags | Outcome | Learning | Evidence | Applies when |
|---|---|---|---|---|---|---|
| L-0xx | 2026-12-05 | `store:all` `stage:tools` | ⚠️ Gotcha | Medusa 2.23.2 has a peer dependency on React 19 (`react-dom ^19.3.1`); the official starter still pins React 18, so `npm install` fails until React and its types are bumped to 19 | npm ERESOLVE, 2026-12-05 | Starting or upgrading any Medusa backend |
| L-0xx | 2026-12-05 | `store:all` `stage:tools` | ⚠️ Gotcha | Medusa's store API drops `variants.options.option_id` / `.option.title` when asked for them field by field; ask for `*variants.options` (and `*options`) to get each variant's option titles | Integration test, 2026-12-05 | Storefronts and feeds reading variant colour/size |
