# Payments notes (agent A2, 2026-12-06)

> Branch `agent/payments`. Owns `store/backend/src/modules/dice-roll/**`, `src/subscribers/dice-*`,
> `src/api/store/dice/**`, `integration-tests/dice/**`, the payment block of `medusa-config.ts`, and this file.
> Nothing here is final. The coordinator copies accepted rows into `decisions/` and `learnings/`.

## 1. PayPal plugin comparison (checked 2026-12-06, npm registry + `npm pack` source read)

There is no official Medusa v2 PayPal module. I compared every Medusa v2 PayPal plugin on npm that was
updated in 2026. Downloads are the last 30 days (api.npmjs.org, 2026-11-06 to 2026-12-05).

| | **@easypayment/medusa-payment-paypal** | @alphabite/medusa-paypal | @jenisn/medusa-paypal |
|---|---|---|---|
| Latest version | 1.3.17, published 2026-12-03 | 0.2.6, published 2026-04-17 | 2.0.1, published 2026-07-19 |
| Medusa compatibility (peer deps) | `@medusajs/* ^2.12.0`: accepts our 2.23.2 | pinned to **exactly 2.13.6**: npm refuses 2.23.2 without `--legacy-peer-deps` | `>=2.13.6`: accepts 2.23.2 |
| Licence | MIT | MIT | MIT |
| Downloads / 30 days | 6,376 | 3,455 | 131 |
| Runtime dependencies | none | `@paypal/paypal-server-sdk` 1.0.0, `libphonenumber-js` | same as alphabite (it's a fork of the same repo) |
| Size unpacked | 2.6 MB (includes an Admin UI) | 144 KB | 144 KB |
| Credentials | Entered in Medusa Admin (manual Client ID/Secret, or PayPal's partner "Connect" button); stored in our Postgres, AES-256-GCM-encrypted when `PAYPAL_ENCRYPTION_KEY` is set | Plugin options from env (`clientId`, `clientSecret`) | Same as alphabite |
| **Partial refunds** | ✅ sends an explicit amount; refuses zero/NaN amounts instead of refunding the whole capture | ❌ **ignores the amount: always refunds every capture in full** (`refundCapturedPayment({ captureId })` with no amount) | ❌ same bug |
| Refund idempotency | ✅ `PayPal-Request-Id` = capture id + amount, retries 5xx/429 safely | ❌ none | ❌ none |
| Amount checks | ✅ authorise reads the session amount/currency from our database, not from client data | ⚠️ trusts `input.data.amount` | ⚠️ same; adds an "order approved?" check |
| Webhooks | ✅ signature verified with PayPal's verify API, replay window (60 min), events stored and retried, optional rate limit | ✅ signature verified, no replay window | same as alphabite |
| Third-party calls | Only `api-m.paypal.com` / `api-m.sandbox.paypal.com`, **plus** the optional "Connect to PayPal" flow, which goes through the author's partner service (`mbjtechnolabs.com`). Alert webhooks are off unless `PAYPAL_ALERT_WEBHOOK_URLS` is set | PayPal only | PayPal only |
| Other notes | Adds a PayPal "partner attribution" (BN) code to API calls (commission to the plugin author from PayPal, no cost to us). A migration sets the default environment to **live**, so pick Sandbox explicitly in Admin | Unmaintained since April 2026 | One maintainer, little use |

**Winner: `@easypayment/medusa-payment-paypal` 1.3.17 (pinned exactly).**
Why: it's the only one that can do the dice-roll refund correctly. A 6 refunds the item total *excluding postage*,
which is a partial refund; the other two would refund the whole PayPal capture, postage included, which breaks our
terms (§6) and our budget. It's also the only one that's current, accepts Medusa 2.23 cleanly and has no runtime dependencies.

**How we use it safely**
- Use **manual credentials** in Admin (Settings → PayPal → "insert credentials manually"), **not** the "Connect to PayPal"
  button, so nothing goes through the author's onboarding service.
- Set `PAYPAL_ENCRYPTION_KEY` (long random string) and `PAYPAL_ENCRYPTION_STRICT=true` on every server, so the client
  secret is never stored in plain text.
- Choose **Sandbox** in Admin until the owner goes live.
- Leave `PAYPAL_ALERT_WEBHOOK_URLS` and `PAYPAL_REQUEST_LOG` unset.
- Re-read the diff before every version bump (pinned exact, no `^`).
- Trade-off: credentials live in the database (encrypted), not in env vars as the brief asked. The plugin has no
  env-only mode. Env holds only the switch and the encryption key.

## 2. What I built
- **PayPal** (`@easypayment/medusa-payment-paypal` 1.3.17, pinned) in the payment block of `medusa-config.ts`, **off unless
  `PAYPAL_ENABLED=true`**. Providers `pp_paypal_paypal` (PayPal buttons) and `pp_paypal_card_paypal_card` (PayPal-hosted
  card fields). In production the server refuses to boot with PayPal on and no `PAYPAL_ENCRYPTION_KEY`.
  Checked locally: migrations run and the server boots with Stripe and PayPal side by side. **Not yet tested against a
  real PayPal sandbox account** (needs the owner's sandbox app, §5).
- **Stripe** unchanged from A1 (official module, test keys only). `automaticPaymentMethods: true` means cards, Apple Pay,
  Google Pay and Klarna are switched on in the Stripe dashboard, not in code.
- **Stripe `capture: true` is right for the dice roll (confirms A1's proposed row).** The refund needs captured money,
  and with capture at checkout the roll and refund can happen straight after payment. Providers that capture later
  (PayPal set to "authorize") are covered by the `payment.captured` subscriber.
- **Dice-roll module** `src/modules/dice-roll` (table `dice_roll`): `order_id` unique (index covers soft-deleted rows too),
  `roll` 1–6 (check constraint), `won`, `status` (no_win · refund_pending · refunded), `refund_amount`, `refund_id`,
  `refunded_at`, `refund_attempts`, `last_error`, `forced`, `created_at`.
- **When an order is rolled** (all must hold; `lib/eligibility.ts`):
  1. `DICE_PROMO_ENABLED=true`: global kill switch, **default off**.
  2. The order's sales channel metadata has `dice_roll.enabled === true`. A missing key = off, so `sleep-tiktok-shop`
     and any marketplace channel never roll (D-031). Meta orders check out on our site, so they're in `sleep` and roll.
  3. Placed inside the window: the channel's `starts_at`/`ends_at`, else `DICE_PROMO_START`/`DICE_PROMO_END`. Date-only
     values are whole UK days (Europe/London, BST-aware). No date = no limit on that side.
  4. Fully paid (captured ≥ total, total > 0), not cancelled.
  5. Delivery country `gb` (includes Northern Ireland). **Jersey, Guernsey and the Isle of Man get no roll** (terms §3).
- **Roll:** `crypto.randomInt(1, 7)` on the server, once. Triggers: `order.placed` and `payment.captured` subscribers, plus
  the store API rolls a paid, eligible order on first read if the subscriber hasn't yet. Racing callers all get the same
  stored roll (unique constraint). `DICE_FORCE_ROLL=1..6` is for tests only: it throws at boot and at roll time when
  `NODE_ENV=production`; forced rolls are flagged and left out of the audit's win rate.
- **Refund on a 6** (`lib/dice.ts → refundWin`): amount = the order's **item total** (after discounts, VAT included,
  **delivery excluded**), through Medusa's `refundPaymentWorkflow`, so it goes back via the original provider (Stripe or
  PayPal). Idempotent three ways: a lock per order, a fixed provider idempotency key per roll and payment
  (`dice-roll:<roll id>:<payment id>`), and a check for refunds already made with that key. Never refunds more than a
  payment still holds (e.g. after a cancellation refund, terms §7). Emits `dice_roll.won` and `dice_roll.refunded`.
  A failed refund stays `refund_pending` with `last_error`.
- **Store API** `GET /store/dice/:order_id` (below).
- **Audit** `npm run dice:audit`: orders, rolls, wins, win rate vs 1/6 (with a z-score), each face's count, refunded
  wins and £, and every win not yet refunded. `npm run dice:audit -- --retry` re-sends unpaid refunds (safe to repeat).
- **Tests:** 12 unit tests (fairness over 60,000 rolls, forced roll blocked in production, flags, channel settings,
  dates incl. BST, unpaid/cancelled/island orders, refund split, audit maths) and 9 integration tests on Postgres (a 6
  refunds £24 of a £27.95 order exactly once despite 4 concurrent/repeat refund calls; 6 concurrent rolls store one;
  the payment.captured subscriber rolls on its own; flag off; channel off / key missing / before start; unpaid and
  Jersey orders; forced roll refused in production; the API's buyer check, shape and pence). Full suite: 31 unit,
  26 integration passing (1 skipped: A1's live Stripe test needs a key).

## 3. Store API for the thank-you page (A3)
`GET /store/dice/:order_id` with headers `x-publishable-api-key` (the sleep key) and **`x-order-email: <order email>`**
(or `?email=`; the header keeps it out of logs). The publishable key must belong to the order's channel.

- **200**: `{ order_id, roll, won, created_at, refund_amount, status }`, exactly the mock's `DiceRoll` type in
  `store/storefront/lib/payments/dice.ts`: flat (no wrapper), `refund_amount` in **pence** (null when not won),
  `status` one of `no_win` · `refund_pending` · `refunded`.
- **404 `code: "not_found"`**: unknown order, wrong email or wrong channel (all look the same on purpose).
- **404 `code: "not_rolled"`, `reason`**: the buyer's order gets no roll. Reasons: `promo_disabled`, `channel_off`,
  `before_start`, `after_end`, `not_paid`, `cancelled`, `outside_uk`. Hide the dice; for `not_paid` retry once after ~2 s.

**Differences from the storefront mock** (A3 to change):
1. Send the order's email in `x-order-email`; drop the `itemTotalPence` argument (the server works the amount out).
2. Use the **Medusa order id** (`order_...`). The thank-you page today passes the payment provider's reference.
3. Handle the 404s above: no dice panel for `not_rolled`.
4. `refund_amount` is the item total **after discounts** (e.g. the £29 add-on pillowcase counts as £29). The mock uses
   the subtotal, which would show £39.
5. The backend decides on/off per channel; show the panel whenever the API returns 200 rather than gating on
   `brand.promotion.enabled` alone.
6. Product and basket pages must say Channel Islands / Isle of Man orders get no roll (terms §3).
7. PayPal buttons in checkout: the plugin's storefront package is `@easypayment/medusa-paypal-ui` (same author, same
   version line; vet it the same way before installing).

## 4. Outside my owned paths (each needed, all small)
| File | Change | Why |
|---|---|---|
| `store/backend/medusa-config.ts` | Payment block (Stripe + PayPal), `plugins` entry for PayPal, and one `modules` line registering `./src/modules/dice-roll` | Brief allows the payment block; a module must be registered here |
| `store/backend/package.json` + lock | `@easypayment/medusa-payment-paypal` 1.3.17 (exact) and the `dice:audit` script | Brief asks for `npm run dice:audit`. The lockfile also dropped one unused ("extraneous") nested TypeScript entry |
| `store/backend/jest.config.js` | Integration tests match `integration-tests/{http,dice}` | Otherwise jest never runs the tests in my owned folder |

## 5. What's left / for the coordinator
- **Payment providers on the UK region:** `paymentProviderIds()` in `src/lib/seed-store.ts` (A1) only adds Stripe and the
  manual provider. Add `pp_paypal_paypal` (and `pp_paypal_card_paypal_card` if we want PayPal's card fields too) when
  `PAYPAL_ENABLED=true`, then `npm run settings:apply`. Until then, enable PayPal per region in Admin → Settings → Regions.
- **`.env.example` (A1):** add `PAYPAL_ENABLED=false`, `PAYPAL_ENCRYPTION_KEY=`, `PAYPAL_ENCRYPTION_STRICT=true`,
  `DICE_PROMO_ENABLED=false`, `DICE_PROMO_START=`, `DICE_PROMO_END=`, and a comment that `DICE_FORCE_ROLL` is tests-only.
- **Emails (terms §5 and §6 promise them):** the roll result in the confirmation email and "your refund has been sent".
  Events are emitted (`dice_roll.won`, `dice_roll.refunded`, data `{ id, order_id }`), but no notification provider or
  template exists yet. Whoever owns email wires a subscriber + template.
- **Automatic retry:** a failed refund waits for `npm run dice:audit -- --retry`. Terms promise 3 working days, so add a
  scheduled job (e.g. `src/jobs/dice-refund-retry.ts`, hourly, calls `refundWin` for `refund_pending` rows older than
  10 min). `src/jobs` isn't mine; it's ~15 lines.
- **Order cap (terms §6 OWNER DECISION):** not built. If the owner sets a cap, it's one `Math.min` in `rollForOrder`.
- **Employees can't win (terms §3):** no automatic check; handle by hand (refund_id lets us trace).
- **Stripe live run:** with a real `sk_test_` key, run A1's Stripe test and one forced-6 order end to end.
- I didn't touch A10's paths (`modules/channels`, `api/feeds`, `api/hooks/tiktok-shop`, `jobs/channels`, `subscribers/channels`).

## 6. Owner tasks (each ≤ 45 min)
1. **Dice-roll dates** (blocks launch copy): when does "Roll a 6" start and end? They aren't in DECISIONS. Today the
   `sleep` channel has no dates and env has none, so it would run with no end date once switched on. (5 min)
2. **Order cap** (terms §6): yes/no, and the amount. (5 min)
3. **PayPal sandbox** (30 min): developer.paypal.com → Apps & Credentials → Sandbox → create app. Start the backend with
   `PAYPAL_ENABLED=true` and a `PAYPAL_ENCRYPTION_KEY` in `store/backend/.env`, then Admin → Settings → PayPal → choose
   **Sandbox** → "insert credentials manually" → paste Client ID and Secret. Don't use the "Connect to PayPal" button.
   Don't paste the secret in chat or git.
4. **Stripe dashboard** (20 min, after the Stripe account exists): turn on Apple Pay, Google Pay and Klarna under
   Payment methods; add the webhook endpoint and copy its secret into `.env` as `STRIPE_WEBHOOK_SECRET`.
5. **Weekly:** `npm run dice:audit` in the weekly review; any "Wins NOT yet refunded" → `npm run dice:audit -- --retry`. (5 min)

## 7. Proposed DECISIONS rows
| ID | Date | Decision | Why | Alternatives | Revisit when | Status |
|---|---|---|---|---|---|---|
| D-0xx | 2026-12-06 | PayPal via `@easypayment/medusa-payment-paypal` (pinned 1.3.17), manual sandbox credentials, encrypted at rest, partner "Connect" flow not used | Only plugin that refunds a partial amount (needed: dice refunds exclude postage) and has idempotent refunds; current and Medusa 2.23-compatible | `@alphabite/medusa-paypal`, `@jenisn/medusa-paypal` (both refund the full capture); write our own provider | Plugin unmaintained > 6 months, a security issue, or Medusa ships an official PayPal module | **Proposed** |
| D-0xx | 2026-12-06 | Stripe captures at checkout (`capture: true`) | Confirms A1's proposed row: the dice refund needs captured money | Authorise, capture on dispatch | As A1's row | **Proposed: A2 confirms** |
| D-0xx | 2026-12-06 | Dice roll: global kill switch `DICE_PROMO_ENABLED` (default off) + per-channel `dice_roll` settings; channel dates win over env dates; no date = no limit | Money moves automatically, so it's off until switched on on purpose; per-store control per T3-HANDOVER/04 §3 | Channel setting only | When the owner sets dates | **Proposed** |
| D-0xx | 2026-12-06 | The prize = the order's item total after discounts (VAT included), delivery excluded; island (JE/GG/IM) delivery addresses get no roll | Matches the terms' "price of the items" and §3's island exclusion | Refund the pre-discount subtotal | Legal review (F3-03) | **Proposed** |

## 8. Proposed LEARNINGS rows
| ID | Date | Tags | Outcome | Learning | Evidence | Applies when |
|---|---|---|---|---|---|---|
| L-0xx | 2026-12-06 | `store:all` `stage:tools` | ⚠️ Gotcha | `@alphabite/medusa-paypal` 0.2.6 and its fork `@jenisn/medusa-paypal` 2.0.1 ignore the refund amount and refund the whole PayPal capture | Source read (`refundCapturedPayment({ captureId })`, no amount), 2026-12-06 | Any partial refund (dice prize, part returns) via PayPal |
| L-0xx | 2026-12-06 | `store:all` `stage:tools` | ⚠️ Gotcha | Medusa's `model.text().unique()` makes a *partial* unique index (`WHERE deleted_at IS NULL`); a soft-deleted row then lets a duplicate in. Hand-edit the migration when uniqueness must be absolute | Generated migration, 2026-12-06 | Any "exactly once" table (rolls, imports) |
| L-0xx | 2026-12-06 | `store:all` `stage:tools` | ✅ Win | Medusa 2.23's `refundPaymentWorkflow` takes an `idempotency_key` that reaches Stripe and de-duplicates replays | Integration test: 4 refund calls → 1 refund, 2026-12-06 | Automated refunds |
