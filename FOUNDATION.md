# FOUNDATION — Medusa store live in ~3 weeks (replaces LAUNCH-WEEK Days 3–6)

> Why this exists: the owner chose to build on Medusa now (D-014), so the 6-day Shopify plan no longer fits.
> Goal by end of week 3: Quiet Space Ltd trading, sleep store live on Medusa with Stripe + PayPal, the dice-roll offer working,
> and every order flowing into our own database. A waitlist page collects emails from week 1 (D-019).
> Owner time: 20 h/week. 🧑 = you · 🤖 = Claude · 🤝 = together · ⚡ = ≤ 15 min. Tasks ≤ 45 min.
> When asked "what's next?", give the next 1–3 unticked 🧑 tasks from here.

## Blockers to clear first (they gate everything else)
| What | Why it blocks | Owner | By |
|---|---|---|---|
| Company registered (Quiet Space Ltd) | Stripe, PayPal Business and the bank account need it | 🧑 | End of week 1 |
| **Brand name + domain** (deferred by owner) | Waitlist SEO, email domain, social handles, storefront. A temporary domain wastes SEO work | 🧑 | **Middle of week 2 at the latest**. Until then Claude builds with "Evenfall" as a swap-out token |
| Samples ordered | The silk set can't be photographed, specced or stocked without them | 🧑 | Week 1 |

## WEEK 1 — Company, accounts, skeleton (owner ≈ 20 h)
- [x] **F1-01** ⚡🧑 Holding company name chosen: **Quiet Space Ltd** (D-017)
- [ ] **F1-02** 🧑 Verify identity with GOV.UK One Login (20–30 m) (= L1-02)
- [ ] **F1-03** 🧑 Incorporate Quiet Space Ltd at Companies House: £100, SIC 47910 (45 m) (= L1-03)
- [ ] **F1-04** 🧑 Order silk samples from 3 suppliers by express courier (`stores/sleep/products.md` §sourcing) (30 m) (= L2-06)
- [ ] **F1-05** 🧑 Business bank account once the certificate arrives (Tide / Starling / Monzo) (30 m)
- [ ] **F1-06** 🧑 Create free accounts with a business email: Supabase, Railway, Vercel, Cloudflare. Add Claude-safe access (Claude gives the steps) (40 m)
- [x] **F1-07** 🤖 *(done 2026-12-06: PRs #1 storefront base, #6 Medusa backend merged; local dev + seed + 33 tests)* Scaffold the store as code in this repo: `store/backend` (Medusa v2), `store/storefront` (Next.js). Local dev runs, seed data from `products.md`
- [ ] **F1-08** 🤖 Database schema for the data asset: orders, products, experiments, learnings, ad spend, rolls (`08-analytics-dashboards` §4b)
- [ ] **F1-09** 🤖 Waitlist page (brand tokens from `brand.md`) + email capture into our DB + Klaviyo; deploy to Vercel
- [ ] **F1-10** 🧑 Start organic posting: 3 short videos about silk/sleep rituals (AI label on where used) (60 m)

## WEEK 2 — Build the shop (owner ≈ 20 h)
- [ ] **F2-01** 🧑 **Decide the brand name**, buy the domain, claim handles (60 m) (= L2-04)
- [ ] **F2-02** 🧑 Stripe account for Quiet Space Ltd (needs company + bank) (30 m)
- [ ] **F2-03** 🧑 PayPal Business account (20 m)
- [ ] **F2-04** 🤖 *(product page, basket, test checkout merged 2026-12-06, PRs #2–#3; homepage + Medusa wiring with A3)* Storefront: homepage, product page, basket, checkout, from prototype v2 (`mockups/sleep-store/`)
- [ ] **F2-05** 🤖 Payments: Stripe (official module) + PayPal (vetted community plugin), test mode
- [ ] **F2-06** 🤖 Dice-roll module: server-side roll on paid order, store result, automatic refund minus postage, thank-you page reveal, weekly audit query (`10-legal-ops` §2b)
- [ ] **F2-07** 🤖 Order emails (Resend), UK shipping rates shown before checkout, 14-day returns flow
- [x] **F2-08** 🤖 *(drafts merged 2026-12-06, PR #4; legal review still F3-03)* Policies + promotion T&Cs drafts: returns (14 days, D-018), shipping, privacy, cookies, terms
- [ ] **F2-09** 🧑 Review all pages on your phone; send fixes (45 m)
- [ ] **F2-10** 🧑 Photograph samples (if arrived): unboxing, texture, set on a plain backdrop (45 m)
- [ ] **F2-11** 🧑 Keep posting: 3–5 videos (60 m)

## WEEK 3 — Go live (owner ≈ 20 h)
- [ ] **F3-01** 🤖 Production deploy: **Hetzner** (Medusa + Redis, D-032; was Railway), Supabase (Postgres, backups on), Vercel (storefront), domain + SSL
- [ ] **F3-02** 🤖 Tracking: GA4, Meta pixel + CAPI, TikTok pixel + Events API, Google Merchant Center product feed
- [ ] **F3-03** 🧑 One legal review of the dice-roll promotion + T&Cs (solicitor or Trading Standards) (45 m + their time)
- [ ] **F3-04** 🧑 ICO registration + data protection fee (~£52) (15 m)
- [ ] **F3-05** 🧑 Real test orders: Stripe card, Apple Pay, PayPal; force a "6" in test mode and check the refund (45 m)
- [ ] **F3-06** 🤖 Launch checklist (`03-store-build` §2) + compliance checklist (`10-legal-ops` §1–2b); report gaps
- [ ] **F3-07** 🧑 Fix gaps, switch payments to live, email the waitlist 🚀 (60 m)
- [ ] **F3-08** 🤝 `weekly-review`: what worked, first learnings, next 3

## Parked (owner said "decide later")
- Brand name (deadline above) · VAT voluntary registration (P0-06; watch the £90k threshold monthly) · AI chat assistant (after launch, `04-ai-chatbot`)
