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
_(filled in below as the work lands)_
