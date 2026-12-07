# Storefront notes

## 2026-12-05 · Scaffold (`agent/storefront-scaffold`)
- Built `store/storefront` as a plain Next.js app (not the Medusa starter) with a mock catalog, so the product page and checkout can be built in parallel before the backend exists. `lib/catalog.ts` is the only file to change when Medusa is ready.
- Products: Silk Sleep Set £59, Silk Pillowcase £39, Contoured Eye Mask £24 (stores/sleep/products.md, 2026-12-04). Launch colours Champagne and Midnight; sizes Standard and King. Proposed prices (Pillowcase Pair £69, second pillowcase add-on £29, two sets £110) are left out until the owner approves them.
- Images are the prototype's AI mock-ups and keep their label.
- **Proposed decision (for the coordinator):** storefront starts from plain Next.js rather than the Medusa Next.js starter; revisit when A1's backend lands.

## 2026-12-07 · A3 definition of done (`agent/storefront`)

### What changed
- **Medusa everywhere (D-014).** The mock catalogue and the localStorage basket are gone. Products come from the Store API (publishable key → `sleep` channel). The basket is a Medusa cart in an httpOnly cookie (`ef_cart`, 30 days). Checkout saves the contact and address on the cart, opens a Medusa **payment session** and completes the cart into a **Medusa order**. The direct Stripe Checkout route (`/api/checkout`) and the `stripe` server package were removed.
- **Payments.** Stripe through Medusa's Stripe provider, with Stripe's Payment Element (cards, Apple Pay, Google Pay, and Klarna if switched on in Stripe). Needs `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` here and the Stripe module enabled in the backend. Outside production (or with `ALLOW_TEST_ORDERS=true` on staging) Medusa's built-in `pp_system_default` places a no-payment **test order**. **PayPal: not built.** A2 (payments) hasn't merged, so there is no PayPal provider in Medusa yet. To add it: offer a `paypal` method in `lib/payment-methods.ts` when the provider id appears, and render PayPal's button in place of `StripePayment`.
- **Offers (D-024).** Pillowcase Pair £69 is its own product. The set page has "Add a second pillowcase, £29" (adds the matching single pillowcase); Medusa's automatic promotion `SLEEP-ADDON-PILLOWCASE` takes £10 off. The basket shows "£39 → £29 · £29 with your Silk Sleep Set", an "Offers −£10" row and the total (£88 for set + case). The £29 shown before adding is `brand.offers.addonPillowcase.pricePence`; keep it in step with the backend's `offers.price_gbp`.
- **Delivery (D-022, D-026).** Jersey (JE), Guernsey (GY) and Isle of Man (IM) postcodes are accepted and sent as `je`/`gg`/`im`, so Medusa picks that zone's rate. Island shoppers see a customs note and that the dice roll excludes them (A7's terms). Delivery is priced by Medusa in the basket (provisional GB address) and again for the real address.
- **Dice.** A2 hasn't merged: the thank-you page still shows the **labelled preview**. `DICE_API=true` switches to `GET /store/dice/:order_id` (shape as planned; 404 = "your roll is on its way"). Island orders get no roll.
- **Homepage** from the prototype (hero, proof strip, range, dice offer with significant terms + link, comparison, materials, ritual, "we're new" reviews block, questions). `/shop` lists all 5 products.
- **Content (A7).** `/policies/<slug>` and `/pages/<slug>` render `content/`; HTML comments stripped, `internal: true` skipped, draft banners kept. Placeholders filled from config/env (brand name, domain, support/privacy email, company number, address, ICO number, promo dates, our cookie names). Unfilled ones show "[to be confirmed: …]"; `CONTENT_STRICT=true` fails the build instead.
- **Consent and tracking (D-028).** Banner with Accept all / Reject non-essential / Choose (equal weight, nothing pre-ticked; `ef_consent`, 180 days). Events go to `window.dataLayer` only, each with an `event_id`. The Meta Pixel and TikTok Pixel load only after advertising consent and only if their ids are set; they forward our events with the same id. **Purchase `event_id` = the Medusa order id**, so A10's Conversions API can de-duplicate by sending that id.
- **Order metadata for A5/A10.** Cart metadata (copied by Medusa onto the order): `channel` (`meta` when `utm_source` is facebook/instagram/meta/fb/ig or there's an `fbclid`, else `web`), `utm_*`, `fbclid`, `ttclid`, `attributed_at`, `ad_consent` (+ `ad_consent_at`), `marketing_consent`, `marketing_consent_brand`, `gift`, `storefront`. UTMs are kept in memory only until add-to-bag (no cookie), so a full reload before adding loses them.
- **SEO.** `sitemap.xml`, `robots.txt` (blocks /cart, /checkout, /thank-you; `NEXT_PUBLIC_ALLOW_INDEXING=false` blocks everything on staging), canonical URLs and JSON-LD from `NEXT_PUBLIC_SITE_URL`, availability from Medusa stock. `proxy.ts` returns a **real 404** for unknown products, policies and pages (Cache Components would otherwise stream a 200).
- **Delivery estimate** skips England & Wales bank holidays (gov.uk, checked 2026-12-07; list runs to end of 2029, extend yearly).

### Checked (2026-12-07, local backend at merged A1 code)
- `npm run lint`, `typecheck`, `test` (8 unit tests), `build`: pass. Build works without a backend (empty shop).
- Browser end-to-end on the production build: set (Mist/King) + £29 add-on → basket £98 − £10 = **£88, free delivery** → checkout with SW1A 1AA → Medusa order #4 with `{channel: meta, utm_source: instagram, ad_consent: true, …}`; dataLayer had `purchase` with `event_id` = order id and `dice_roll`. Same flow with JE2 3AB → order #2 in the Jersey zone, no dice.
- Mobile Lighthouse (production build, localhost, simulated throttling): home 97 / a11y 100 / SEO 100, LCP 2.7 s; product 97/100/100, LCP 2.5 s; shop 98/98/100, LCP 2.4 s; dice terms 98/100/100, LCP 2.3 s. Observed LCP is < 0.1 s locally; with real (devtools) slow-4G throttling LCP is **1.6 s** (home) and **1.7 s** (product). The simulated figure overstates it because the localhost trace loads all JS before paint. Re-measure on the real host. Basket and checkout score low on SEO only because they are `noindex` on purpose.

### Not done / left for others
- PayPal (A2), real dice endpoint (A2), Stripe end-to-end (needs test keys in the backend; not run).
- Newsletter form from the prototype: left out (no email tool connected).
- D-029 research (PR #7) store-UX items: done here: delivery + returns line by the CTA (U1), delivery date (U2), sticky mobile buy bar with price + CTA above the fold (U3), honest pricing (U6), a "we're new" reviews block with no stars or counts (#7, display side). Left: express wallets are in Stripe's Payment Element but need Apple Pay domain verification and Klarna switched on (A2/owner); the review engine itself (A1 + automation); "Made in / ships from / certificate" block per product (A7 copy; the homepage strip and specs cover it for now).
- Compliance: **"Most chosen"** (D-027) shows on the set's card and page from `product.metadata.badge`. The compliance check is still pending; set the badge to null or reword it in the backend data file before launch unless sales back it.

### Owner tasks
1. Promotion dates: set `NEXT_PUBLIC_PROMO_START` / `NEXT_PUBLIC_PROMO_END` once decided (5 min).
2. When Stripe exists: put the **publishable** test key in the hosting dashboard as `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (the secret key goes in the backend only) (10 min).
3. Support email, company number, registered address, ICO number: set the `NEXT_PUBLIC_*` values listed in `.env.example` as they arrive (10 min).
4. Decide on "Most chosen" before 5 Jan (D-027) (5 min).

### Proposed entries (for the coordinator)
- Decision (Proposed): the storefront talks to Medusa only on the server (Server Actions), with the cart id in an httpOnly cookie; prices are never computed in the storefront. Supersedes the scaffold's Stripe Checkout route.
- Decision (Proposed): purchase `event_id` = Medusa order id for pixel/CAPI de-duplication; `order.metadata.channel` = `meta` | `web` set by the storefront from UTMs (A5's rule).
- Learning (Gotcha, `store:all` `stage:tools`): with Next 16 Cache Components, `notFound()` after the shell streams keeps a 200 status, and a proxy rewrite to an on-demand page also loses the 404 on the first hit. Rewrite to the prebuilt `/_not-found` route with `{ status: 404 }`.
- Learning (Gotcha, `store:all` `stage:tools`): Medusa v2's store order endpoint doesn't return `metadata`, but cart metadata is copied to the order (checked in Postgres); read it with the admin API.
