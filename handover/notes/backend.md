# Backend notes (agent A1, 2026-12-05)

> Branch `agent/backend`. Owns `store/backend/**` and `store/docker-compose.yml`. Run instructions: `store/backend/README.md`.
> Nothing here is final. The coordinator copies accepted rows into `decisions/DECISIONS.md` / `learnings/LEARNINGS.md`.

## 1. What I built
- **Medusa 2.23.2** backend in `store/backend` (official starter, pinned), Node ≥ 22.22, plus `store/docker-compose.yml` (Postgres 16, Redis 7).
- **One command** after `docker compose up -d`: `npm run local` (makes `.env` with random secrets, migrates, seeds, creates the admin user, starts server + admin on :9000).
- **Multi-store** (T3-HANDOVER/04 §3): sales channels `sleep` (on), `studio`, `ritual` (off). Tags `pillar:rest|movement|ritual`. Only Sleep products seeded. B2B customer group "B2B: studios" + draft price list "Studio trade prices (stub)" with no prices.
- **UK region**, GBP, prices VAT-inclusive, GB tax **0%**. One switch: `VAT_REGISTERED` (env) + `npm run settings:apply`.
- **Catalogue from one file** `store/backend/data/sleep-products.json`: Silk Sleep Set £59, Silk Pillowcase £39, Contoured Eye Mask £24, Silk Scrunchies £15 (prices from `stores/sleep/products.md`, 2026-12-04). Handles, option titles ("Colour", "Pillow size") and values (Champagne/Midnight, Standard/King) match the storefront mock catalog (PR #1). Each variant carries `metadata.storefront_id` = the mock catalog variant id. Mist and Oat are in the file but `enabled: false`.
- **Delivery:** Royal Mail Tracked 48 £3.95, free when the items total ≥ **£35**. The threshold is one value in the data file; `npm run settings:apply` pushes it to a live database.
- **Stripe** (official module) from env, **test keys only**: a live key throws at boot unless `STRIPE_ALLOW_LIVE=true`. No PayPal (A2).
- **Brand token** `BRAND_NAME` (default "Evenfall") in `src/lib/settings.ts`, overridable by env.
- **Tests (all passing locally):** `npm run build`, `npm run typecheck`, 6 unit tests, 4 integration tests (seed; £59 set checkout with free delivery and 0% VAT; £24 mask checkout with £3.95 delivery; threshold switch £35 → £50 → £35). A 5th test runs a real Stripe test-card checkout when `STRIPE_API_KEY=sk_test_...` is exported. It is skipped without a key and **has not been run yet**.

## 2. How to run
See `store/backend/README.md`. Short version:
```bash
cd store && docker compose up -d && cd backend && npm install && npm run local
```
Admin: http://localhost:9000/app (login in `store/backend/.env`). Storefront key: `npm run keys`.

## 3. Pending offers: how I'd build them (not seeded, owner decision first)
All three are built so that **stock stays on the real silk items**, the **shelf price stays the everyday price** (no fake "was" prices), and every rule carries a `sales_channel_id` condition so it only runs on Sleep.

| Offer | Build it as | Why |
|---|---|---|
| **Two Silk Sleep Sets £110** (£8 off two) | **Automatic promotion**, type buy-get: buy 2 of the Silk Sleep Set (any colour/size), £4 off each of those 2 | Customers can mix colours and sizes without us creating 16 bundle variants. Stock comes off the normal set variants. Refunds and the dice roll see two normal £59 lines with a visible £8 multi-buy discount, which is honest and easy to audit. A bundle product would need its own page, its own feed entry and kit stock for every colour × size pair. |
| **Pillowcase Pair £69** (two cases, one colour) | **Bundle product** "Silk Pillowcase Pair" with variants Colour × Pillow size, each variant an **inventory kit** pointing at the matching pillowcase inventory item with `required_quantity: 2` | `products.md` lists it as its own SKU, so it should have its own page, Google Merchant feed entry and analytics row. Kits share stock with single pillowcases, so we never oversell. "One colour" is enforced by the variant. |
| **Add a second pillowcase £29** (on the set page) | **Automatic promotion**, buy-get: buy 1 Silk Sleep Set, get 1 Silk Pillowcase £10 off (apply to 1 per set) | Price is enforced server-side, so the £29 is only available with a set. A separate £29 product could be bought on its own and would undercut the £39 case. The storefront just adds the normal pillowcase to the cart with the add-on label. |

Order of work once approved: Pair first (product data only, add to `sleep-products.json` + a kit step in the seed), then the two promotions in a `src/scripts/promotions.ts` that reads amounts from the data file. About 2–3 hours including tests.

## 4. What's left / known gaps
- **Free delivery threshold: £35 vs £50.** Seeded at £35 (storefront and products.md optimisation, 2026-12-04). The older handover brief says £50. One value to change.
- **Placeholders, to replace with real numbers:** product weights (`weight_g`) and opening stock (12 per set/case variant, 20 per mask/scrunchie variant) are estimates, not supplier data. Stock location address is blank.
- **Scrunchies options:** I gave the 3-pack a "Colour" option (Champagne / Midnight) like the mask. If the pack is mixed colours, it becomes a single variant.
- **Medusa creates its own "Default Sales Channel" and "Default Publishable API Key"** on migration. I left them alone; the storefront must use the "Evenfall storefront (sleep)" key (`npm run keys`). Deleting the defaults is safe later.
- **Stripe capture:** set to `capture: true` (take the money at checkout) so the dice-roll refund can run straight away. A2 should confirm this fits the dice-roll flow.
- **Stripe webhook** endpoint is wired by the module (`/hooks/payment/stripe_stripe`) but needs a webhook secret from the Stripe dashboard (A2/A6).
- **Production:** Redis modules (event bus, workflow engine, locking) switch on when `REDIS_URL` is set; tests run in-memory and need Postgres only. File storage (Supabase/R2) and email notifications are not configured yet. Product images are not seeded (no real photos yet).
- **Local Docker on this Mac:** OrbStack started from the command line; the `docker compose` sub-command wasn't linked, so I used `docker-compose` (both work; `db:reset` tries both).

## 5. Owner tasks (each ≤ 45 min)
1. **Pick the free delivery threshold:** £35 (current) or £50. (5 min)
2. **Say yes/no to the three offers:** two sets £110, Pillowcase Pair £69, add-on second pillowcase £29. (10 min)
3. **Scrunchies:** one colour per pack (Champagne / Midnight) or a mixed pack? (5 min)
4. **When ready for payments:** create a Stripe account, copy the **test** secret key (`sk_test_...`) into `store/backend/.env` as `STRIPE_API_KEY`. Do not paste it in chat or git. (20 min)
5. Optional: open the OrbStack app once so `docker compose` works as well as `docker-compose`. (2 min)

## 6. Proposed DECISIONS rows
| ID | Date | Decision | Why | Alternatives | Revisit when | Status |
|---|---|---|---|---|---|---|
| D-0xx | 2026-12-05 | Multi-buy offers are Medusa **promotions** (two sets £110, add-on case £29); the Pillowcase Pair is a **bundle product with inventory kits** | Promotions keep stock and shelf prices honest and let customers mix options; the pair is a real SKU that needs its own page and feed entry | Bundle products for all three; separate £29 add-on product | After the offers' first 100 orders | **Proposed: owner to approve the offers first** |
| D-0xx | 2026-12-05 | Stripe captures at checkout (`capture: true`) | The dice-roll refund needs captured money; no manual capture step for the owner | Authorise, capture on dispatch | If chargebacks or cancelled-before-dispatch refunds become common | **Proposed: A2 to confirm** |
| D-0xx | 2026-12-05 | Free UK delivery threshold seeded at £35, one setting (`delivery.free_delivery_threshold_gbp`) | Matches the storefront and the 2026-12-04 optimisation round | £50 (older brief) | Owner decision | **Proposed: owner to confirm** |

## 7. Proposed LEARNINGS rows
| ID | Date | Tags | Outcome | Learning | Evidence | Applies when |
|---|---|---|---|---|---|---|
| L-0xx | 2026-12-05 | `store:all` `stage:tools` | ⚠️ Gotcha | Medusa 2.23.2 has a peer dependency on React 19 (`react-dom ^19.3.1`); the official starter still pins React 18, so `npm install` fails until React and its types are bumped to 19 | npm ERESOLVE, 2026-12-05 | Starting or upgrading any Medusa backend |
