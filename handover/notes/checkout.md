# Checkout notes (`agent/checkout`)

## 2026-12-05 · Basket, checkout and thank-you

### What was built
- **`/cart`**: lines from `useCart()` with image, title, variant, gift tag, quantity stepper (1 to 10), remove and line total; subtotal, delivery (`shippingFor`), total including delivery, "spend £X more for free UK delivery" note, promotion terms from `brand.promotion` next to the Checkout button, and an empty state linking to `/`.
- **`/checkout`**: email, UK delivery address (name, two address lines, town, postcode checked against the UK format; Jersey, Guernsey and Isle of Man postcodes are refused), country fixed to United Kingdom, an optional marketing checkbox (never pre-ticked), an order summary and the **total including delivery on the Pay button**, with the promotion terms underneath. Errors use an error summary (focused, `role="alert"`, links to each field) plus inline messages tied to inputs with `aria-describedby` / `aria-invalid`.
- **`POST /api/checkout`** (`app/api/checkout/route.ts`): takes variant IDs, quantities, gift flags, contact and address. It **ignores any client prices** and re-prices everything from `lib/catalog.ts` and `lib/shipping.ts` (`lib/payments/order.ts`). Rejects unknown variants, duplicate lines, quantities outside 1 to 10, more than 20 lines, bad JSON, bodies over 16 KB and non-UK addresses (400). Then:
  - `STRIPE_SECRET_KEY` set: creates a Stripe Checkout Session (GBP, each item as its own line, delivery as a separate fixed shipping amount, UK address attached to the payment, success `/thank-you?session_id={CHECKOUT_SESSION_ID}`, cancel `/checkout`).
  - No key and not production: **dev-only mock payment**. Returns a signed reference and goes straight to thank-you. No money moves.
  - No key in production: 503 "Payments aren't available". The mock refuses to run when `NODE_ENV=production` (checked with `next start`).
- **`/thank-you`**: verifies the reference on the server (Stripe: session retrieved and `payment_status === "paid"`; mock: HMAC signature checked and re-priced from the catalog), shows the order summary, clears the basket once, and shows the **dice reveal preview** (only when `brand.promotion.enabled`). Mock orders carry a visible "Dev-only mock payment" label.
- **Dice preview** (`lib/payments/dice.ts`): `getDiceRoll(orderId)` returns the planned `GET /store/dice/:order_id` shape `{ order_id, roll, won, created_at, refund_amount, status }`. Clearly labelled "Preview only" on the page. It is a stable placeholder derived from the order id, not a real roll, and nothing is refunded.
- **Analytics**: `begin_checkout` (checkout page load) and `purchase` (thank-you, once per order) pushed to `window.dataLayer` only, GA4 ecommerce shape. No pixels.
- **PayPal seam**: `lib/payments/types.ts` defines `PaymentProvider` (`createCheckout`, `confirm`); `lib/payments/index.ts` picks the provider and routes returning references by prefix. PayPal is added as `lib/payments/paypal.ts` plus a `method` field in the request.

### How to test
```sh
cd store/storefront && npm install
npm run lint && npm run typecheck && npm run build
npm run dev -- -p 3102
```
1. Add items on a product page, open `/cart`, change quantities, go to `/checkout`, submit empty to see errors, fill a UK address (e.g. SW1A 1AA), Pay. Without a Stripe key you land on `/thank-you` with the mock label and the dice preview; the basket empties.
2. API checks:
```sh
# valid -> 200 { url: ".../thank-you?session_id=mock_..." }
curl -s -X POST localhost:3102/api/checkout -H 'content-type: application/json' \
  -d '{"email":"a@example.com","address":{"name":"A B","line1":"1 Street","town":"London","postcode":"SW1A 1AA"},"lines":[{"variantId":"silk-pillowcase--champagne-standard","quantity":1}]}'
# unknown variant or quantity 9999 -> 400
```
3. Stripe test mode: put `STRIPE_SECRET_KEY=sk_test_...` in `.env.local`, restart, pay with card `4242 4242 4242 4242`, any future date, any CVC.

### Deviations and decisions to note
- **Address is collected on our page and attached to the Stripe payment** (`payment_intent_data.shipping`, country GB) instead of turning on Stripe's own address form, so shoppers don't type it twice. UK-only is enforced by our server validation. If the owner prefers Stripe to collect it, switch to `shipping_address_collection: { allowed_countries: ["GB"] }`.
- **Crown Dependencies (JE, GY, IM) are refused** as "not UK". Northern Ireland (BT) is accepted; legal-ops §2 notes NI pulls in EU GPSR, so the owner should confirm.
- The **free-delivery threshold comes from `brands/sleep.ts` (£35)**; the A1 brief mentions £50. Backend and brand config must agree before launch.
- Marketing consent is recorded in Stripe session metadata only (`marketing_consent: yes/no`); nothing is synced to an email tool yet.
- No shared files were edited. `stripe` (v23.2.0, npm, 2026-12-05) was added to package.json; variable names added to `.env.example`.

### What's left
- Swap the mock dice for the real `GET /store/dice/:order_id` (payments agent), including buyer verification (order token or email).
- Order creation in Medusa (A1) and a Stripe webhook (`checkout.session.completed`) so orders are recorded even if the shopper closes the tab before `/thank-you`. Today nothing is stored server-side.
- PayPal button and provider (payments agent).
- Link "Full terms" next to the promotion once the terms page exists (content agent); add the promotion start date to `brand.promotion.terms`.
- Order confirmation email (states 14-day cancellation right).
- Consent banner before any tag reads `dataLayer`.

### Owner tasks
1. Create a Stripe account for Quiet Space Ltd and copy the **test** secret key (`sk_test_...`) into `.env.local` locally and into the hosting dashboard as `STRIPE_SECRET_KEY`. Never commit it.
2. Set `SITE_URL` in the hosting dashboard to the live domain so Stripe returns shoppers to the right site.
3. Confirm: deliver to Northern Ireland at launch? Exclude Jersey, Guernsey, Isle of Man?
4. Confirm the free-delivery threshold (£35 in brand config vs £50 in the backend brief).

### Proposed entries (for the coordinator)
- Decision (Proposed): checkout uses Stripe Checkout (hosted page) via a storefront API route until Medusa carts exist; address collected on our page. Revisit when A1's backend and A2's payments land.
