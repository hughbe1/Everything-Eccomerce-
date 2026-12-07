# Storefront (Next.js 16 + Medusa Store API)

One codebase, themed per brand (`brands/<store>.ts`). Sleep is the only active brand. Medusa is the source of truth
for products, prices, promotions, delivery and orders (D-014); the storefront never prices anything itself.

## Run it
```sh
# 1. Backend (see store/backend/README.md)
cd store && docker-compose up -d && cd backend && npm install && npm run local
npm run keys            # copy the "Evenfall storefront (sleep)" key

# 2. Storefront
cd ../storefront
cp .env.example .env.local   # set MEDUSA_BACKEND_URL and MEDUSA_PUBLISHABLE_KEY
npm install
npm run dev             # http://localhost:3000
npm run lint && npm run typecheck && npm test && npm run build
```
Node ≥ 22. Without the Medusa env vars the site still builds (CI), with an empty shop.

## How it is put together
| Path | What |
|---|---|
| `lib/medusa.ts` | Server-only Store API client (publishable key → `sleep` sales channel) |
| `lib/catalog.ts` | Products and region from Medusa, cached with `use cache` (1 min) |
| `lib/cart-server.ts`, `lib/actions/cart.ts` | Medusa cart in an httpOnly cookie (`ef_cart`); Server Actions add/update lines. Medusa applies the £29 add-on promotion and picks the delivery zone |
| `lib/actions/checkout.ts`, `lib/payment-methods.ts` | Details → payment session (Stripe Payment Element, or Medusa's test provider outside production) → cart completed into a Medusa order |
| `app/checkout/complete/route.ts` | Return URL for Stripe redirect methods (3-D Secure, Klarna) |
| `lib/payments/dice.ts` | Dice roll for /thank-you: labelled preview until `DICE_API=true` switches to A2's `GET /store/dice/:order_id` |
| `lib/consent.ts`, `components/ConsentBanner.tsx`, `components/Pixels.tsx` | Consent banner; Meta/TikTok pixels only after advertising consent; UTM capture |
| `lib/analytics.ts` | Events to `window.dataLayer` (view_item, add_to_cart, begin_checkout, purchase, dice_roll), each with an `event_id` |
| `lib/content.ts`, `scripts/sync-content.mjs` | Renders `content/policies` and `content/pages` (A7); copied into `generated/content.json` before dev/build |
| `proxy.ts` | Real 404 status for unknown products, policies and pages |
| `components/product/delivery.ts` | Delivery estimate: 2pm UK cut-off, weekends and England & Wales bank holidays |
| `brands/sleep.ts` | Brand name, delivery copy, promotion terms and dates, offers |
| `tests/*.test.mts` | `npm test` (Node's test runner): delivery dates, postcodes |

## Environment
Every variable is listed by name in `.env.example`. Notes:
- `ALLOW_TEST_ORDERS` and the Stripe key are read at **build** time for the checkout shell, so set them before `npm run build`.
- `CONTENT_STRICT=true` makes the build fail while any `{{PLACEHOLDER}}` in content/ is unfilled. Turn it on for the launch build.
- `NEXT_PUBLIC_ALLOW_INDEXING=false` on staging so robots.txt blocks crawlers.

## Screenshots
`docs/screenshots/` (desktop 1440 px and phone 390 px, made against the local backend on 2026-12-07).
