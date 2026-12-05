# Commerce backend (Medusa v2)

One Medusa backend for every store in the portfolio. Each brand is a **sales channel**:
`sleep` is live, `studio` and `ritual` are switched-off placeholders.

- Medusa **2.23.2** (npm, checked 2026-12-05), needs **Node ≥ 22.22**
- Local Postgres 16 + Redis 7 from `store/docker-compose.yml`
- Stripe in **test mode only** (live keys are refused). PayPal is added by the payments agent.

## Run it locally (first time, about 5 minutes)

You need Node 22.22+ and Docker (OrbStack on this Mac).

```bash
cd store
docker compose up -d          # Postgres + Redis. If "compose" is unknown, use: docker-compose up -d
cd backend
npm install
npm run local                 # creates .env, migrates, seeds, creates the admin user, starts the server
```

- Admin: http://localhost:9000/app. Log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `store/backend/.env`
  (the password is random and made for you on first run).
- Store API: http://localhost:9000/store/... Every call needs the header
  `x-publishable-api-key`. Get the Sleep key with `npm run keys` (use the one called
  "Evenfall storefront (sleep)", not Medusa's built-in "Default Publishable API Key").

After the first time, `npm run dev` is enough.

## Commands

| Command | What it does |
|---|---|
| `npm run local` | `setup` then `dev`. Safe to run every time |
| `npm run setup` | Make `.env` if missing, run migrations, seed (skips if already seeded), create admin user |
| `npm run dev` | Start server + admin with reload |
| `npm run seed` | Seed an empty database (stops if the UK region already exists) |
| `npm run settings:apply` | Push changed delivery price/threshold, the VAT switch and payment providers to an existing database |
| `npm run db:reset` | **Local only.** Drop and recreate the database, then `setup`. Refuses non-localhost databases |
| `npm run keys` | Print publishable API keys and their sales channels |
| `npm run build` | Production build into `.medusa/server` |
| `npm test` | Unit tests + integration tests (needs `docker compose up` for Postgres) |
| `npm run typecheck` | TypeScript check |

## What the seed creates

| Thing | Value |
|---|---|
| Store | Quiet Space Ltd, GBP only, default channel `sleep` |
| Sales channels | `sleep` (on), `studio` (off), `ritual` (off), `sleep-tiktok-shop` (off: future TikTok Shop order import; no dice settings, D-031) |
| Region | "United Kingdom": GB (incl. Northern Ireland), Jersey, Guernsey, Isle of Man (D-026). GBP, prices **VAT-inclusive** |
| Tax | One tax region per country, all **0%** ("not VAT-registered"). One switch: `VAT_REGISTERED` (then GB and Isle of Man 20%, Jersey and Guernsey 0% as exports) |
| Stock location | UK warehouse (manual fulfilment), linked to `sleep` |
| Delivery | Royal Mail Tracked 48, one option per zone: UK (GB + NI), Jersey, Guernsey, Isle of Man. Placeholder rate **£3.95** each, **free when items total ≥ £35** (D-022) |
| Channel settings | `sleep` channel metadata: `launch_date` 2027-01-05 (D-025), `dice_roll` {enabled, starts_at, ends_at} (dates open), `pillar` |
| Products | From `data/sleep-products.json`: Silk Sleep Set £59, Silk Pillowcase £39, **Silk Pillowcase Pair £69**, Contoured Eye Mask £24, Silk Scrunchies £15 |
| Options | `Colour`: Champagne, Midnight, Mist, Oat on the set, pillowcase and Pair (D-023); mask and scrunchies Champagne, Midnight only · `Pillow size`: Standard (50×75), King (50×90) |
| Pair | Inventory kit: each Pair takes 2 of the matching single pillowcase from stock (no stock of its own) |
| Offers | Automatic promotion `SLEEP-ADDON-PILLOWCASE`: with each Silk Sleep Set, one pillowcase is £29 (£10 off). `sleep` channel only (D-024) |
| Feed fields | Stable SKUs (`SLP-...`), GTIN in `variant.ean` (from `gtins` in the data file, empty until GS1 barcodes), brand = `BRAND_NAME`, `metadata.condition` "new", `material`, Colour/Pillow size as real options, ordered `images` (first = main), origin country + HS code (placeholders) |
| Tags | `pillar:rest`, `pillar:movement`, `pillar:ritual` (Sleep products get `pillar:rest`) |
| API key | "Evenfall storefront (sleep)", scoped to the `sleep` channel |
| B2B | Customer group "B2B: studios" + draft price list "Studio trade prices (stub)" with no prices |

Handles, option titles and values match the storefront mock catalog (`store/storefront/lib/catalog.ts`).
Each variant's `metadata.storefront_id` holds the mock catalog's variant id (e.g. `silk-sleep-set--champagne-standard`)
so the storefront can switch over without renaming. SKUs look like `SLP-SET-CHAM-STAN`.

## Changing things

| To change | Edit | Then |
|---|---|---|
| A price, product text, stock, colours on/off | `data/sleep-products.json` | Fresh DB: `npm run db:reset`. Live DB: change it in Admin (seed never overwrites) |
| Add-on price or switching the offer off | `data/sleep-products.json` → `offers` (`price_gbp`, `active`) | `npm run settings:apply` |
| A zone rate or the free-delivery threshold | `data/sleep-products.json` → `delivery` | `npm run settings:apply` (a new zone needs a fresh seed or Admin) |
| Launch date, dice-roll on/off and dates | `data/sleep-products.json` → `channel` | `npm run settings:apply` |
| VAT registration | `VAT_REGISTERED=true` in env | `npm run settings:apply`. Shelf prices stay the same; 20% VAT is then counted inside them |
| Brand name | `BRAND_NAME` in env (default "Evenfall", in `src/lib/settings.ts`) | Restart |
| Stripe | `STRIPE_API_KEY=sk_test_...` and `STRIPE_WEBHOOK_SECRET` in `.env` | `npm run settings:apply`, restart |

## Environment variables

Names are in `.env.example` (no values in git). `npm run env:init` writes a local `.env` with local values and random secrets.

| Name | Used for |
|---|---|
| `DATABASE_URL`, `REDIS_URL` | Postgres, Redis (Supabase / Railway in production) |
| `JWT_SECRET`, `COOKIE_SECRET` | Auth. Long random strings in production |
| `STORE_CORS`, `ADMIN_CORS`, `AUTH_CORS` | Allowed browser origins |
| `MEDUSA_BACKEND_URL`, `MEDUSA_WORKER_MODE`, `DISABLE_MEDUSA_ADMIN` | Deployment (server vs worker on Railway) |
| `BRAND_NAME`, `COMPANY_NAME`, `VAT_REGISTERED` | Business switches |
| `STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_ALLOW_LIVE` | Stripe. Live keys need `STRIPE_ALLOW_LIVE=true` on purpose |
| `ENABLE_MANUAL_PAYMENT` | Lets the no-payment "system" provider run in production. Keep unset |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Local admin user made by `npm run setup` |
| `DB_HOST`, `DB_USERNAME`, `DB_PASSWORD` | Test database (set in `.env.test` for local docker) |

## Tests

- `src/lib/__tests__/catalog.unit.spec.ts`: data file rules (handles, 4 set colours, prices, Pair kit, add-on £29, no £110/£79 seeded, no default badge).
- `integration-tests/http/seed-and-checkout.spec.ts` (runs against a throwaway database):
  - seed creates region, 0% VAT-inclusive tax, channels, catalogue, tags and the B2B stub; a second seed is skipped
  - checkout: Silk Sleep Set → free delivery, £59 total, order placed
  - checkout: eye mask alone → £3.95 delivery, £27.95 total
  - moving the threshold to £50 with `settings:apply` charges postage on a £39 pillowcase, and back
  - set + pillowcase = £88; set + 2 pillowcases = £127; 2 sets + 2 pillowcases = £176; pillowcase alone = £39
  - Pillowcase Pair £69 order reserves 2 of the matching single pillowcase
  - `sleep-tiktok-shop` exists, is off, has no dice settings, holds every Sleep product; the storefront key stays `sleep`-only
  - every seeded variant maps to a Meta catalogue item with SKU, brand, condition, material, colour, price; only images and GTINs are missing (expected)
  - Jersey, Guernsey, Isle of Man: £3.95 under £35, free from £35, order places; Belfast (BT) uses the UK zone; a Jersey-only rate change leaves GB alone
  - **Stripe** checkout with Stripe's test card: runs only when `STRIPE_API_KEY=sk_test_...` is exported, otherwise skipped

## Notes for other agents

- **Payments (A2):** Stripe provider id is `pp_stripe_stripe`, set up with `capture: true` and automatic payment methods,
  so money is captured at checkout and the dice-roll refund can run straight after. The manual provider `pp_system_default`
  is only enabled outside production. Promotions should carry a `sales_channel_id` rule so they stay per store.
- **Storefront (A3):** region "United Kingdom" (covers GB, NI, JE, GG, IM), currency `gbp`, amounts are in pounds (59, not 5900). Use `npm run keys`. Launch date is in the `sleep` channel's metadata.
- **Feeds (later):** `src/lib/feed.ts` maps a Medusa product to Meta catalogue fields (TikTok Shop uses the same data); `missing` lists what blocks a listing. Query products with `*options,*variants.options` so option titles come back.
- **Dice roll (A2):** read `sales_channel.metadata.dice_roll` (`enabled`, `starts_at`, `ends_at`; null dates = not scheduled) so it works per store. Own-store channels only (D-031): a channel with no `dice_roll` key (e.g. `sleep-tiktok-shop`) never rolls.
- **Data (A5):** store = sales channel name, pillar = product tag `pillar:*` (also in `product.metadata.pillar`).
- **Infra (A6):** run two Railway services from one build: `MEDUSA_WORKER_MODE=server` and `=worker`. Tests need Postgres only.
