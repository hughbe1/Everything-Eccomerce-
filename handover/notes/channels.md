# Channels notes (agent A10, 2026-12-07)

> Branch `agent/channels`. Owns `store/backend/src/{modules/channels,api/feeds,api/hooks/tiktok-shop,jobs/channels,subscribers/channels}/**`, their tests, the channel lines in `.env.example`, one module line in `medusa-config.ts` and one shared file, `src/api/middlewares.ts` (see §6).
> Nothing here is final. The coordinator copies accepted rows into `decisions/DECISIONS.md` / `learnings/LEARNINGS.md`.

## 1. What I built (everything is OFF until its flag and credentials are set)

| Part | What it does | Switch |
|---|---|---|
| **Product feeds** | `GET /feeds/meta.csv` (Meta Commerce Manager), `GET /feeds/google.xml` (Merchant Center, RSS 2.0 + `g:`), `GET /feeds/report.json` (what each variant is missing). Built on `src/lib/feed.ts`. Only **published** products in the **`sleep`** channel, UK region prices (the shelf price, VAT-inclusive), stock available to `sleep`. Items missing an image, price or SKU are **left out** of the feed and listed in the report, so a platform never gets a broken item. Google category per product (override with `product.metadata.google_product_category`); marketplace title override `product.metadata.feed_title` (for `content/marketplace/listings.md`). | `FEEDS_ENABLED=true`. Optional `FEED_TOKEN` → every feed needs `?token=…`. `STOREFRONT_URL` for product links |
| **TikTok Shop connector** | Implements `handover/notes/backend.md` §3b. **Order import** into `sleep-tiktok-shop`: webhook `POST /hooks/tiktok-shop` (signature-checked) + catch-up job every 15 min. Idempotent on the TikTok order id (unique column). Unknown SKU → order **held** + owner alert, never guessed. TikTok's prices as paid, delivery fee, a "paid outside Medusa" transaction, stock **reserved** (Pair kits reserve 2 pillowcases), our Royal Mail shipping option attached so it ships in Admin like any order. No email to the buyer from us, no dice (D-031). **Cancellations** on TikTok cancel the Medusa order and release stock. **Stock** pushed to TikTok when it changes (own-store order or cancel) and every 15 min (only changed SKUs; full push nightly). **Tracking** pushed to TikTok on `shipment.created`. **Returns/refunds** mirrored onto the order (`metadata.tiktok_returns`) with an alert to receive returned goods in Admin. **Listing sync** (daily): matches listings by seller SKU, pushes the store price where TikTok differs (same price everywhere), alerts for products not yet listed. **Auth**: `/hooks/tiktok-shop/auth` callback stores tokens + shop cipher; daily job refreshes the token. | `TIKTOK_SHOP_ENABLED=true` + app key/secret. Stock push and listing sync have their own flags (`TIKTOK_SHOP_PUSH_STOCK`, `TIKTOK_SHOP_PUSH_LISTINGS`). Imports also wait until the owner enables the `sleep-tiktok-shop` channel in Admin (alert says so) |
| **Meta Conversions API** | Server `Purchase` on `order.placed`, own-store (`sleep`) orders only, **only if** `order.metadata.ad_consent === true` **and** `order.metadata.event_id` is set (the browser pixel's id, for de-duplication). Hashed (SHA-256) email, phone, name, city, postcode, country, customer id; `fbp`/`fbc`/IP/user agent if the storefront passes them. Sent at most once per order (log table), failures retried hourly for 3 days. | `META_CAPI_ENABLED=true` + `META_PIXEL_ID` + `META_CAPI_ACCESS_TOKEN`. `META_CAPI_TEST_EVENT_CODE` for Events Manager's test tab |
| **TikTok Events API** | Same rules, same `event_id`, to `business-api.tiktok.com/open_api/v1.3/event/track/`. | `TIKTOK_EVENTS_ENABLED=true` + `TIKTOK_PIXEL_CODE` + `TIKTOK_EVENTS_ACCESS_TOKEN`. `TIKTOK_PURCHASE_EVENT` (default `Purchase`) |

**Module `channels`** (`src/modules/channels`): tables `tiktok_shop_order` (order link + state), `channel_state` (sync cursors, last stock pushed, stored TikTok tokens), `channel_alert` (owner alerts), `conversion_event` (one row per order × platform). Migration included.

**Owner alerts** are rows in `channel_alert` plus a `warn` log line. There is no Admin screen for them yet (admin routes/widgets are outside my paths): next step is a small Admin widget or a daily email (§5).

**Tests (all against fixtures or fakes, never the live APIs):** 23 unit (feeds CSV/XML/escaping/report, TikTok signing, webhook check, order mapping from recorded order fixtures, hashing, event payloads, flags off by default) and 15 integration (feeds off/token/report/shelf price; TikTok import once ×3 triggers, total £108, reservations, stock push 6−2=4 and no re-send, unknown-SKU hold + alert, cancel releases stock, disabled-channel wait, fulfil + tracking push once, returns mirror, auth callback + refresh, listing price push, webhook 404/401/200; ad events sent once with consent + event_id, nothing without, failed platform retried alone). Full `npm test`: 39 unit + 32 integration pass, 1 Stripe test skipped (needs a key, as before). `npm run build` and `db:migrate` pass.

## 2. Sources (dated) and what to re-verify before go-live

| Fact | Source (checked) | Confidence |
|---|---|---|
| TikTok Shop API host `open-api.tiktokglobalshop.com`, version **202309** paths (`/order/202309/orders/search`, `/product/202309/products/{id}/inventory/update`, `/fulfillment/202309/orders/{id}/packages`, `/return_refund/202309/returns/search`, `/authorization/202309/shops`), signing (sorted params + path + body, wrapped in app secret, HMAC-SHA256), `x-tts-access-token` header, token URLs `auth.tiktok-shops.com/api/v2/token/get|refresh` | Open-source client ecomphp/tiktokshop-php (master, read 2026-12-06), which cites the official signing page. **The official docs (partner.tiktokshop.com/docv2) render only with JavaScript and could not be read from here** | Medium. Re-verify in Partner Center → API docs (owner task 3). Newer versions (e.g. 202407+) exist for some calls; set `TIKTOK_SHOP_API_VERSION` if needed |
| Webhook signature = HMAC-SHA256(app_key + raw body, key app_secret) in `Authorization`; types 1 order status, 2 reverse order, 6 deauthorised, 7 auth expiring, 12 return status | ecomphp/tiktokshop-php `Webhook.php`; hookdeck.com/webhooks/tiktok-shop/verify (2026-12-06) | Medium |
| Order JSON field names (`line_items[].seller_sku`, `sale_price`, `payment.total_amount`, `recipient_address.district_info`) and statuses (`UNPAID`, `ON_HOLD`, `AWAITING_SHIPMENT`… `CANCELLED`) | From memory of the 202309 schema; fixtures in `__tests__/fixtures` are made up in that shape | **Low until checked**: compare one real order JSON with the fixture before switching on |
| Meta: de-duplication by `event_name` + `event_id`, 48 h window | developers.facebook.com/docs/marketing-api/conversions-api/deduplicate-pixel-and-server-events (search result, 2026-12-06) | High |
| Meta Graph API version `v24.0` (default, override `META_GRAPH_API_VERSION`) | Not confirmed (changelog not read) | Re-verify |
| TikTok Events API endpoint v1.3 `event/track`, `Access-Token` header, de-dup by event + `event_id` within 48 h | Tealium, LiveRamp and TikTok's Adobe/mParticle guides (search results, 2026-12-06); official TikTok API docs not read | Medium. TikTok renamed standard events (`CompletePayment` → `Purchase`, per a Magento vendor blog): whatever the pixel fires, set `TIKTOK_PURCHASE_EVENT` to the same name |
| Google product category paths | Google product taxonomy (from memory) | Re-check against google.com/basepages/producttype/taxonomy.en-GB.txt |

## 3. Contract with the storefront (A3)

Put these on the **cart's** `metadata` before completing it (Medusa copies them to the order):

```json
{ "ad_consent": true,
  "event_id": "<the same id the Meta Pixel and TikTok Pixel used for this Purchase>",
  "ad_context": { "fbp": "_fbp cookie", "fbc": "_fbc cookie", "ttclid": "...", "ttp": "_ttp cookie",
                  "client_ip_address": "...", "client_user_agent": "...", "event_source_url": "https://…/checkout" } }
```

- `ad_consent` must be the boolean `true` from the same consent choice that gates the browser pixels (privacy notice). Anything else → nothing is sent.
- No `event_id` → nothing is sent (otherwise the Purchase would count twice). `ad_context` is optional; it improves match rates.
- Browser pixel event names must be `Purchase` (Meta) and the value of `TIKTOK_PURCHASE_EVENT` (TikTok).

## 4. Owner set-up checklist (each ≤ 45 min; do them in order)

1. **Meta catalogue from the feed (30 min, once photos exist).** Set on the backend: `FEEDS_ENABLED=true`, `FEED_TOKEN=<long random string>`, `STOREFRONT_URL=https://<shop domain>`. Open `https://<backend>/feeds/report.json?token=…` and check `items_listable` > 0 (today it's 0: no product photos). Commerce Manager → Catalogue → Data sources → Add items → Data feed → Scheduled feed → URL `https://<backend>/feeds/meta.csv?token=…`, daily, currency GBP.
2. **Google Merchant Center (30 min).** Products → Add product source → File → "Add a file from a URL" → `https://<backend>/feeds/google.xml?token=…`, daily, UK/English. Set up delivery (Royal Mail, £3.95, free from £35) and the returns policy in Merchant Center itself (the feed doesn't carry them).
3. **TikTok Shop app registration (45 min, after Quiet Space Ltd and the Seller Center account exist).** partner.tiktokshop.com → create a developer account → create a **custom app** for your own shop → scopes: orders, products, inventory, fulfilment, returns/refunds, authorisation. Redirect URL: `https://<backend>/hooks/tiktok-shop/auth`. Webhook URL: `https://<backend>/hooks/tiktok-shop` (subscribe to order status, reverse order, return status, deauthorisation). While there, open the API docs and check the version and the order fields against §2 (send a screenshot to the dev).
4. **Connect the shop (20 min).** Put `TIKTOK_SHOP_APP_KEY`, `TIKTOK_SHOP_APP_SECRET`, `TIKTOK_SHOP_ENABLED=true` (and optionally `TIKTOK_SHOP_AUTH_STATE`) in the Railway dashboard, restart, then open the app's authorisation link from Partner Center and approve. The callback page says "TikTok Shop connected". Find Royal Mail's shipping provider id in Seller Center (or ask the dev to list it) → `TIKTOK_SHOP_SHIPPING_PROVIDER_ID`.
5. **List products and switch on (45 min).** Create each listing in Seller Center using the SKUs from `/feeds/report.json` as seller SKUs (titles and bullets from `content/marketplace/listings.md`). Then `TIKTOK_SHOP_PUSH_STOCK=true`, `TIKTOK_SHOP_PUSH_LISTINGS=true`, and in Admin → Settings → Sales channels enable **sleep-tiktok-shop**. Place one test order; it should appear in Medusa within 15 minutes.
6. **Meta Conversions API (20 min, after A3's consent banner ships).** Events Manager → your pixel → Settings → Conversions API → Generate access token. Set `META_PIXEL_ID`, `META_CAPI_ACCESS_TOKEN`, `META_CAPI_TEST_EVENT_CODE` (from the Test events tab), `META_CAPI_ENABLED=true`. Place a test order with ads cookies accepted; check "Deduplicated" shows in Test events. Then remove the test code.
7. **TikTok Events API (20 min).** TikTok Ads Manager → Events Manager → your pixel → Settings → Events API → Generate access token. Set `TIKTOK_PIXEL_CODE`, `TIKTOK_EVENTS_ACCESS_TOKEN`, `TIKTOK_EVENTS_TEST_CODE`, `TIKTOK_EVENTS_ENABLED=true`, test as above, then remove the test code.

**Env vars to fill (names only, values in Railway):** feeds `FEEDS_ENABLED`, `FEED_TOKEN`, `STOREFRONT_URL` · TikTok Shop `TIKTOK_SHOP_ENABLED`, `TIKTOK_SHOP_APP_KEY`, `TIKTOK_SHOP_APP_SECRET`, `TIKTOK_SHOP_SHIPPING_PROVIDER_ID`, `TIKTOK_SHOP_PUSH_STOCK`, `TIKTOK_SHOP_PUSH_LISTINGS` (optional: `TIKTOK_SHOP_AUTH_STATE`, `TIKTOK_SHOP_WAREHOUSE_ID`, `TIKTOK_SHOP_ACCESS_TOKEN`/`_REFRESH_TOKEN`/`_SHOP_CIPHER` overrides, `TIKTOK_SHOP_API_VERSION`) · Meta `META_CAPI_ENABLED`, `META_PIXEL_ID`, `META_CAPI_ACCESS_TOKEN` (optional `META_GRAPH_API_VERSION`, `META_CAPI_TEST_EVENT_CODE`) · TikTok events `TIKTOK_EVENTS_ENABLED`, `TIKTOK_PIXEL_CODE`, `TIKTOK_EVENTS_ACCESS_TOKEN` (optional `TIKTOK_PURCHASE_EVENT`, `TIKTOK_EVENTS_TEST_CODE`).

## 5. How the best-run TikTok Shop sellers operate, and what this build does about it (D-029)

From A8's research (`research/inspiration/tiktok-shop.md` on `agent/research`, 2026-12-05; mostly US signals, UK unconfirmed):

| What the best-reviewed, stickiest sellers do | How the connector supports it |
|---|---|
| Sell **bundles/multibuys** (Blissy buy-3-get-1) | The Pair £69 is a real SKU with kit stock, so it lists and syncs like any product; the £29 add-on stays own-store only |
| Run **platform campaigns and creator affiliate** (10–15%) instead of their own site promos | No dice on TikTok (D-031); TikTok's discounts arrive inside `sale_price`/`payment` and are stored on the order, so margin per order is visible in Medusa |
| Keep **listing titles short and spec-led** | `metadata.feed_title` carries the ≤ 60-character titles from `listings.md` without changing store titles |
| Ship fast from **UK stock**, avoid cancellations (they hit shop ratings and reviews) | Stock is pushed on every own-store order and every 15 min, so the two shops can't oversell; tracking is pushed the moment we ship in Admin |
| **Same honest price** everywhere | Daily listing sync pushes the store price to any TikTok SKU that drifts |

## 6. Known gaps / for other agents

- **`src/api/middlewares.ts` is a shared Medusa file** (only one is read). I created it with one entry (raw body for the TikTok webhook signature). If A2 adds one too, merge the `routes` arrays.
- **Listing creation is manual** (Seller Center). Creating products by API needs per-category attributes, a brand id and uploaded images; worth automating once photos exist and the category is fixed.
- **Returns:** mirrored as records + alert; the Medusa return (restock) is done in Admin when the parcel arrives. Refund money stays inside TikTok.
- **Alerts have no Admin screen yet** (rows in `channel_alert` + logs). Suggest an Admin widget or a daily digest email (A6/notifications).
- **Feed today is empty** on purpose: no product photos yet, so every item is blocked on `image_link` (`/feeds/report.json` shows it).
- **Prices in feeds** are region list prices; automatic promotions (the £29 add-on) are not feed prices, as intended.
- **ON_HOLD orders** (TikTok's short buyer-cancel window) are imported to reserve stock; if cancelled, the Medusa order is cancelled and stock released.

## 7. Proposed DECISIONS rows

| ID | Date | Decision | Why | Alternatives | Revisit when | Status |
|---|---|---|---|---|---|---|
| D-0xx | 2026-12-07 | Feeds leave out items that can't list (no image/price/SKU) and report them, rather than sending them | Platforms reject or demote broken items; the report tells the owner what to fix | Send everything and let Meta/Google flag it | First feed upload | **Proposed** |
| D-0xx | 2026-12-07 | Server ad events need both `ad_consent === true` and the browser's `event_id`; no event_id → no server event | Consent rule in the privacy notice; without the id the Purchase counts twice | Send without event_id (double counting) | After 2 weeks of Events Manager data | **Proposed** |
| D-0xx | 2026-12-07 | TikTok listings are created by hand in Seller Center; the backend syncs price, stock, orders, tracking and returns by seller SKU | Category attributes and image upload are per category and change; small catalogue | Full listing creation by API | Catalogue > 20 products or photos final | **Proposed** |

## 8. Proposed LEARNINGS rows

| ID | Date | Tags | Outcome | Learning | Evidence | Applies when |
|---|---|---|---|---|---|---|
| L-0xx | 2026-12-07 | `store:all` `stage:tools` | ⚠️ Gotcha | Medusa's `createOrderWorkflow` refuses a **disabled** sales channel and does **not** reserve stock; call `createReservationsWorkflow` after it and attach a real shipping option, or the order can't be fulfilled in Admin | Integration tests, 2026-12-07 | Importing marketplace orders into Medusa |
| L-0xx | 2026-12-07 | `store:all` `stage:tools` | ⚠️ Gotcha | TikTok Shop Partner docs render only with JavaScript; plain fetches return an empty shell. Read them in a browser, or use a maintained client's source as a secondary reference | Fetch attempts, 2026-12-06 | Any TikTok Shop API work |
