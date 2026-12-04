# Agent handover: Everything-Ecommerce (4 December 2026)

> Read by agents in T3 Code. The PDF version is `handover/HANDOVER.pdf`. Start with `CLAUDE.md`.

- **Repo:** https://github.com/hughbe1/Everything-Eccomerce-
- **Base branch:** `claude/affectionate-sagan-4fbj8v`

## Project snapshot
- **Business:** Portfolio of UK ecommerce stores run with heavy automation. Long-term: a data company selling aggregated, anonymised ecommerce benchmarks through a paid API.
- **Company:** Quiet Space Ltd (being registered). Every store trades under its own brand name. Owner has 20 h/week and ADHD, so tasks stay small (≤ 45 min).
- **First store:** Premium sleep store. Working brand name "Evenfall" (final name not chosen yet, needed by mid week 2). Lead product: the Silk Sleep Set, £59.
- **Platform:** Medusa v2 (2.23.2 on npm, 2026-12-04; Node ≥ 22.22), self-hosted: Railway (server, worker, Redis), Supabase (Postgres), Vercel (Next.js storefront). Payments: Stripe (official module) + PayPal (community plugin, must be vetted).
- **Offer:** "Roll a 6, your order's free": one server-side dice roll per paid order; a 6 refunds everything except postage. Same price for everyone. Rules in knowledge/10-legal-ops §2b.
- **Design:** Reformed-inspired: warm neutral grounds, midnight #1E2A44 as the one signature colour, Tenor Sans + Inter, square black caps buttons, photo-led. Reference: mockups/sleep-store/index.html and stores/sleep/brand.md.
- **Policies:** UK market, GBP. 14-day returns (unused). Not VAT-registered (decide later). Shipping: Royal Mail Tracked 48, £3.95, free over £50.
- **Plan:** FOUNDATION.md: 3 weeks to a live store. A waitlist page goes up in week 1.

## Decisions already made (don't reopen)
- D-010: Lead with the Silk Sleep Set £59; one batch of ~50 sets after samples pass
- D-012: Reformed-inspired visual system
- D-014: Build on Medusa v2 now; our Postgres is the source of truth
- D-015: Dice-roll promotion (1 in 6 orders refunded minus postage)
- D-016: Cheap self-host; Stripe + PayPal
- D-017: Holding company: Quiet Space Ltd
- D-018: 14-day returns, unused items
- D-019: Waitlist page while the store is built

## Waves
- **Wave 1: start now, in parallel:** A1 Backend · A4 Waitlist · A5 Data layer · A6 Infra & CI · A7 Legal, content & SEO
- **Wave 2: start when A1's scaffold PR is merged:** A2 Payments & dice roll · A3 Storefront (A3 can start on the Medusa starter earlier and rebase)
- **Merge order:** A7, A5, A6, A4 whenever ready → A1 → A2 → A3 → coordinator integration pass

## Rules for every agent
1. Read CLAUDE.md (root) first, then only the files your brief lists. It routes everything.
2. Work only in the paths you own. If you need a change elsewhere, write it in handover/notes/<agent>.md for the coordinator.
3. Never edit decisions/DECISIONS.md, learnings/LEARNINGS.md, ROADMAP.md or FOUNDATION.md. Put proposed entries in handover/notes/<agent>.md.
4. Branch agent/<agent-id> from claude/affectionate-sagan-4fbj8v, then open a draft PR back to it. Small commits.
5. No secrets in git. Use .env.example with variable names only. The owner pastes real keys into provider dashboards.
6. UK compliance is non-negotiable: no fake reviews or counts, no countdown timers or fake "was" prices, no health or medical claims, AI images labelled, total price including shipping shown before checkout.
7. The brand name is a single config token (BRAND_NAME="Evenfall"), so it can be swapped later in one place.
8. Date and source every price or external fact you add (e.g. "£5/mo (vendor site, checked 2026-12-05)").
9. Don't put AI model names in commits, PRs or code comments.
10. Finish with: what you built, how to run or test it, what's left, and the owner tasks it creates. Put this in the PR description and handover/notes/<agent>.md.

## Coordinator prompt
```
You are the coordinator for the Everything-Ecommerce project. Repo: https://github.com/hughbe1/Everything-Eccomerce-, base claude/affectionate-sagan-4fbj8v. Read CLAUDE.md, FOUNDATION.md and handover/HANDOVER.md.
Seven agents (A1 to A7) work on branches agent/<slug>, each opening a draft PR. Your job:
1. Review each PR against its "Definition of done" in handover/HANDOVER.md, and check it stayed inside its owned paths.
2. Merge in this order: A7, A5, A6, A4 (whenever ready) → A1 → A2 → A3. Resolve conflicts, then run CI.
3. After each merge, move proposed entries from handover/notes/<agent>.md into decisions/DECISIONS.md and learnings/LEARNINGS.md (keep their formats and next IDs), and tick FOUNDATION.md tasks.
4. Keep a running list of OWNER tasks the agents created. When the owner asks "what's next?", give the next 1–3 small owner tasks only.
5. Do not make platform or offer decisions yourself. Log them as Proposed and ask the owner.
```

## A1 · Commerce backend (Medusa v2) (wave 1, branch `agent/backend`)
- **Owns:** store/backend/**, store/docker-compose.yml
- **Depends on:** Nothing. Other agents depend on this.
- **Reads first:** CLAUDE.md · knowledge/03-store-build/CLAUDE.md · stores/sleep/products.md · stores/sleep/CLAUDE.md · decisions/DECISIONS.md (D-014 to D-018)
- **FOUNDATION tasks:** F1-07

**Definition of done**
- [ ] `npm run build` and the tests pass; `docker compose up` + one command gives a working local backend and admin
- [ ] UK region, GBP, sales channel "sleep", tax set for a non-VAT-registered seller (prices tax-inclusive, 0%)
- [ ] Seed script creates the products below from one data file, so prices can be changed in one place
- [ ] Shipping options: Tracked 48 £3.95, free over £50
- [ ] Stripe module wired from env (test mode). PayPal left to A2
- [ ] README: run, seed, reset, env vars

**Prompt**
```
You are agent A1 (backend) on the Everything-Ecommerce project. Repo: https://github.com/hughbe1/Everything-Eccomerce-, base branch claude/affectionate-sagan-4fbj8v. Create branch agent/backend.
Read CLAUDE.md, then knowledge/03-store-build/CLAUDE.md, stores/sleep/products.md and decisions D-014 to D-018.

Goal: scaffold a production-ready Medusa v2 backend in store/backend (latest 2.x; it was 2.23.2 on 2026-12-04; Node ≥ 22.22), with a docker-compose for local Postgres + Redis in store/docker-compose.yml.
1. Configure one region: United Kingdom, currency GBP. The seller is NOT VAT-registered, so prices are tax-inclusive with a 0% tax rate (make this one setting to flip later).
2. Create sales channel "sleep" (more brands will be added as more channels later).
3. Seed from one data file (store/backend/data/sleep-products.json) built from stores/sleep/products.md:
   - Silk Sleep Set £59: colours Champagne, Midnight, Mist, Oat × sizes Standard (50×75) and King (50×90)
   - Mulberry Silk Pillowcase 22 momme £39: same options
   - Contoured Silk Eye Mask £24
   - Silk Scrunchies 3-pack £15
   - a "Two sets" option at £110 (choose product bundle vs promotion and explain the choice)
4. Shipping: Royal Mail Tracked 48 at £3.95, free over £50. Stock locations: one UK location.
5. Stripe payment module from env (test keys). Do not add PayPal (agent A2 does).
6. Keep the brand name in one config token, BRAND_NAME (currently "Evenfall").
7. Tests: an integration test proving the seed and a checkout in test mode. Document everything in store/backend/README.md and .env.example.
Rules: only touch store/backend/** and store/docker-compose.yml; no secrets in git; proposed decision or learning entries go in handover/notes/backend.md. Open a draft PR to claude/affectionate-sagan-4fbj8v with run instructions and any owner tasks.
```

## A2 · Payments + dice-roll promotion (wave 2, branch `agent/payments`)
- **Owns:** store/backend/src/modules/dice-roll/**, store/backend/src/subscribers/dice-*, store/backend/src/api/store/dice/**, store/backend/integration-tests/dice/**, and the payment-provider block of medusa-config (coordinate in the PR)
- **Depends on:** A1's scaffold merged
- **Reads first:** CLAUDE.md · knowledge/10-legal-ops/CLAUDE.md §2 and §2b · decisions D-015, D-016 · store/backend/README.md
- **FOUNDATION tasks:** F2-05, F2-06

**Definition of done**
- [ ] PayPal plugin chosen with a written comparison; works in sandbox next to Stripe
- [ ] Exactly one server-side roll per paid order (unique constraint), stored with a timestamp
- [ ] A roll of 6 triggers an automatic refund of item total excluding shipping, idempotently
- [ ] Store API endpoint lets the thank-you page read the roll for that order only
- [ ] Feature flag + start/end dates; test-only forced roll that refuses to run in production
- [ ] Audit script: orders, wins, win rate, unpaid wins; tests for all of the above

**Prompt**
```
You are agent A2 (payments + dice roll) on the Everything-Ecommerce project. Repo: https://github.com/hughbe1/Everything-Eccomerce-, base claude/affectionate-sagan-4fbj8v (A1's Medusa scaffold is merged). Branch: agent/payments.
Read CLAUDE.md, knowledge/10-legal-ops/CLAUDE.md §2 and §2b (the legal rules for this promotion), decisions D-015 and D-016, and store/backend/README.md.

Part 1. PayPal. There is no official Medusa v2 PayPal module. Compare the community plugins (on npm 2026-12-04: @easypayment/medusa-payment-paypal, @alphabite/medusa-paypal, @jenisn/medusa-paypal, plus any better ones). Compare release recency, Medusa 2.23 compatibility, licence, downloads and a read of the source for security. Write the comparison to handover/notes/payments.md, integrate the winner in sandbox mode behind env vars, and keep Stripe working (cards, Apple Pay, Google Pay; enable Klarna if the module supports it).

Part 2. Dice-roll module ("Roll a 6, your order's free"):
- On a paid/captured order, generate crypto.randomInt(1, 7) on the server. Persist {order_id (unique), roll, won, created_at, refund_id, refund_amount, status}.
- If roll == 6, refund the item total EXCLUDING shipping through the original payment provider, using Medusa's refund workflow. It must be idempotent and retry-safe, and send an email event.
- GET /store/dice/:order_id returns the roll only to the buyer of that order (validate via cart/order token or email).
- Env flags: DICE_PROMO_ENABLED, DICE_PROMO_START, DICE_PROMO_END. DICE_FORCE_ROLL for tests only; it must throw if NODE_ENV=production.
- Audit script (npm run dice:audit): total orders, rolls, wins, win rate vs 1/6, wins not yet refunded.
- Integration tests: no double rolls, refund amount excludes shipping, flag off = no roll, forced roll blocked in production.
Rules: only your owned paths (plus the payment block in medusa-config, explained in the PR). No secrets in git. Notes in handover/notes/payments.md. Draft PR to claude/affectionate-sagan-4fbj8v.
```

## A3 · Storefront (Next.js) (wave 2, branch `agent/storefront`)
- **Owns:** store/storefront/**
- **Depends on:** A1 merged (can start on the Medusa Next.js starter against a local backend first). Uses A2's dice API and A7's content when ready; mock them until then.
- **Reads first:** CLAUDE.md · mockups/sleep-store/index.html · stores/sleep/brand.md · stores/sleep/competitors/reformed.md · knowledge/03-store-build §2 · knowledge/10-legal-ops §2/§2b · knowledge/12-seo/CLAUDE.md
- **FOUNDATION tasks:** F2-04, F2-07 (front end), F3-02 hooks

**Definition of done**
- [ ] Home, product page, basket, checkout (Stripe + PayPal), thank-you page with the dice reveal, policy pages from content/
- [ ] Matches prototype v2: tokens, fonts, square CTAs, giant footer wordmark, light and dark mode
- [ ] Total price including shipping visible before checkout; promotion terms next to the CTA
- [ ] Mobile Lighthouse ≥ 90 for performance, SEO and accessibility; Product JSON-LD; sitemap and robots
- [ ] Consent banner before any non-essential tag; analytics events pushed to a dataLayer only
- [ ] BRAND_NAME config token used everywhere

**Prompt**
```
You are agent A3 (storefront) on the Everything-Ecommerce project. Repo: https://github.com/hughbe1/Everything-Eccomerce-, base claude/affectionate-sagan-4fbj8v. Branch: agent/storefront.
Read CLAUDE.md, mockups/sleep-store/index.html (the approved design prototype; images in mockups/sleep-store/img are labelled AI mock-ups), stores/sleep/brand.md §3, stores/sleep/competitors/reformed.md, knowledge/03-store-build §2, knowledge/10-legal-ops §2 and §2b, and knowledge/12-seo.

Goal: build store/storefront from the official Medusa Next.js starter, restyled to match the prototype exactly.
- Design: warm neutral tokens, midnight #1E2A44 as the only signature colour, Tenor Sans + Inter, square black caps buttons, hairline dividers, giant wordmark footer, and light and dark mode.
- Pages: homepage sections as in the prototype; product page with colour/size/tier options, a live delivery estimate (2pm cut-off, Tracked 48), accordions and a sticky mobile buy bar; basket; checkout with Stripe + PayPal; thank-you page with the dice reveal (call GET /store/dice/:order_id from agent A2, mock it until it exists); policy, FAQ and about pages rendered from markdown in content/ (agent A7 writes them; use placeholders until then).
- Compliance: show shipping cost and total before checkout; show promotion terms ("1 in 6 chance, UK 18+, one roll per order, refund excludes postage, terms apply") next to the CTA; no review widgets, counts, timers or "was" prices; keep the AI-image labels until real photos replace them.
- Brand name only via the BRAND_NAME config token ("Evenfall" for now).
- SEO and performance: Product JSON-LD, metadata, sitemap and robots, mobile Lighthouse ≥ 90 for performance, SEO and accessibility, LCP < 2.5 s.
- Tracking: a consent banner first; push events (view_item, add_to_cart, begin_checkout, purchase, dice_roll) to a dataLayer only. Pixels come later.
Rules: only store/storefront/**; no secrets; notes in handover/notes/storefront.md; draft PR to claude/affectionate-sagan-4fbj8v with screenshots (desktop and phone).
```

## A4 · Waitlist page (wave 1, branch `agent/waitlist`)
- **Owns:** store/waitlist/**, data/migrations/0001_waitlist.sql
- **Depends on:** None (uses Supabase via env; works locally with a mock)
- **Reads first:** CLAUDE.md · stores/sleep/brand.md · mockups/sleep-store/index.html · knowledge/10-legal-ops §2 (PECR/GDPR) · knowledge/12-seo/CLAUDE.md
- **FOUNDATION tasks:** F1-09

**Definition of done**
- [ ] One fast page in the brand style, deployable to Vercel
- [ ] Email capture with clear consent wording + privacy link; stores email, consent text, timestamp, source and UTM
- [ ] Optional Klaviyo list sync, env-guarded
- [ ] SEO basics: title/meta, OG image, sitemap/robots, one genuinely useful content block (e.g. what momme means)
- [ ] No fake counts or urgency; AI image labelled

**Prompt**
```
You are agent A4 (waitlist) on the Everything-Ecommerce project. Repo: https://github.com/hughbe1/Everything-Eccomerce-, base claude/affectionate-sagan-4fbj8v. Branch: agent/waitlist.
Read CLAUDE.md, stores/sleep/brand.md §3, mockups/sleep-store/index.html, knowledge/10-legal-ops §2 (UK GDPR + PECR consent) and knowledge/12-seo.

Goal: a one-page "coming soon" waitlist for the sleep store in store/waitlist (Next.js, deployable to Vercel), styled like the prototype.
- Copy: the brand promise ("the evening ritual, upgraded"), the Silk Sleep Set at £59, and the dice-roll offer with honest odds ("1 in 6 chance", terms to follow). Brand name only via BRAND_NAME ("Evenfall" for now).
- Email capture through a server route into Supabase table marketing.waitlist. Write the SQL in data/migrations/0001_waitlist.sql: id, email (unique, lowercased), consent_text, consented_at, source, utm_*, created_at. Use the service key from env, never exposed to the browser. Add basic rate limiting and bot protection (honeypot).
- Explicit marketing consent wording plus a link to a privacy notice placeholder. No pre-ticked boxes.
- Optional Klaviyo sync when KLAVIYO_API_KEY is set.
- SEO: title/meta, OG image (mockups/sleep-store/img/set.jpg), sitemap/robots, and a short genuinely useful section (what momme and 6A grade mean).
- No subscriber counts, timers or fake scarcity. Label the AI images.
Rules: only your owned paths; no secrets; notes in handover/notes/waitlist.md; draft PR to claude/affectionate-sagan-4fbj8v with a phone screenshot.
```

## A5 · Data layer & dashboards (the future data product) (wave 1, branch `agent/data`)
- **Owns:** data/** (except data/migrations/0001_waitlist.sql)
- **Depends on:** None to start. Views over Medusa tables come after A1 merges.
- **Reads first:** CLAUDE.md · knowledge/08-analytics-dashboards/CLAUDE.md (esp. §2 KPI formulas, §4b) · experiments/REGISTRY.md · learnings/LEARNINGS.md · decisions/DECISIONS.md
- **FOUNDATION tasks:** F1-08

**Definition of done**
- [ ] SQL migrations for an analytics schema in Postgres (Supabase)
- [ ] Importer that loads experiments, learnings and decisions from the markdown files into tables (idempotent)
- [ ] KPI views using the exact formulas in knowledge/08 §2
- [ ] Privacy rules: no personal data in analytics; aggregates need ≥ 10 records before they can leave the DB
- [ ] Draft OpenAPI spec for the future benchmarks API (design only) + one starter dashboard definition

**Prompt**
```
You are agent A5 (data layer) on the Everything-Ecommerce project. Repo: https://github.com/hughbe1/Everything-Eccomerce-, base claude/affectionate-sagan-4fbj8v. Branch: agent/data.
Read CLAUDE.md, knowledge/08-analytics-dashboards/CLAUDE.md (especially §2 KPI definitions and §4b "own the data"), experiments/REGISTRY.md, learnings/LEARNINGS.md and decisions/DECISIONS.md.

Context: the owner wants this business to become a data company that sells aggregated, anonymised ecommerce benchmarks through a paid API. The database is the asset. The store runs on Medusa v2 with Postgres on Supabase.
Build in data/:
1. migrations/ (plain SQL, numbered from 0002; 0001 belongs to the waitlist agent): schema analytics with tables stores, experiments, learnings, decisions, ad_spend (date, platform, campaign, spend_gbp, impressions, clicks, purchases), content_posts, kpi_targets. Add views daily_kpis and experiment_results using the exact formulas in knowledge/08 §2. Write views over Medusa order tables as a separate migration, guarded so it only applies once Medusa tables exist; document your schema assumptions.
2. importer/: a script (TypeScript or Python) that parses the markdown ledgers (REGISTRY, LEARNINGS, DECISIONS) and upserts rows idempotently. It runs locally against DATABASE_URL.
3. privacy.md: the rules. No personal data (emails, names, addresses) in the analytics schema. Any aggregate that could leave the database needs at least 10 underlying records. Cover retention periods and UK GDPR lawful basis notes.
4. api/benchmarks.openapi.yaml: a DESIGN-ONLY draft of the future paid API (e.g. conversion rate by category, CPA ranges by channel, offer-test outcomes), with auth and rate limits sketched.
5. dashboards/: one starter dashboard spec (weekly scorecard) for Metabase or Looker Studio.
Rules: only data/**; no secrets; notes in handover/notes/data.md; draft PR to claude/affectionate-sagan-4fbj8v.
```

## A6 · Infrastructure, CI & costs (wave 1, branch `agent/infra`)
- **Owns:** infra/**, .github/**
- **Depends on:** None. Deployment configs are finished after A1/A3/A4 exist.
- **Reads first:** CLAUDE.md · knowledge/03-store-build/CLAUDE.md §1b · decisions D-016 · knowledge/tools-and-subscriptions/CLAUDE.md
- **FOUNDATION tasks:** F1-06 guide, F3-01 prep

**Definition of done**
- [ ] infra/COSTS.md: current, dated, sourced prices for Railway, Render, Supabase, Vercel, Upstash, Cloudflare R2, Resend; recommended setup ≤ £40/mo
- [ ] infra/OWNER-SETUP.md: sign-up steps for the owner in ≤ 45-minute chunks, with no secrets in chat
- [ ] Deploy configs (Railway server + worker, Vercel x2), staging and production, backups on, secrets listed by name
- [ ] GitHub Actions CI: install, typecheck, lint and test for store/* and data/* with path filters (passes before the apps exist)
- [ ] Dependabot, and a domain/DNS checklist waiting on the brand name

**Prompt**
```
You are agent A6 (infrastructure) on the Everything-Ecommerce project. Repo: https://github.com/hughbe1/Everything-Eccomerce-, base claude/affectionate-sagan-4fbj8v. Branch: agent/infra.
Read CLAUDE.md, knowledge/03-store-build/CLAUDE.md §1b, decision D-016 and knowledge/tools-and-subscriptions/CLAUDE.md.

Context: Medusa v2 backend (server + worker + Redis) on Railway or Render, Postgres on Supabase, two Next.js apps on Vercel (store/storefront and store/waitlist), images on Supabase Storage or Cloudflare R2, emails via Resend. Target: ≤ £40/month at launch.
1. infra/COSTS.md: look up CURRENT pricing on each vendor's site and record it with the date and URL. Recommend the cheapest reliable combination and say what breaks first as traffic grows.
2. infra/OWNER-SETUP.md: step-by-step sign-ups for the owner (UK, 20 h/week, ADHD-friendly; each step ≤ 45 min). Keys get pasted into provider dashboards, never into chat or git.
3. Deployment as code: Railway config for the Medusa server and worker modes, Vercel config for both Next.js apps, staging and production environments, Supabase daily backups, and infra/ENV.md listing every secret by NAME and which app uses it.
4. .github/workflows/ci.yml: install, typecheck, lint and test for store/* and data/*, with path filters so it passes before those apps exist. Add Dependabot.
5. infra/DOMAIN.md: DNS/SSL/email-auth (SPF, DKIM, DMARC) checklist, blocked until the owner picks the brand name.
Rules: only infra/** and .github/**; no secrets; notes in handover/notes/infra.md; draft PR to claude/affectionate-sagan-4fbj8v.
```

## A7 · Legal drafts, product copy & SEO (wave 1, branch `agent/content`)
- **Owns:** content/**
- **Depends on:** None
- **Reads first:** CLAUDE.md · knowledge/10-legal-ops/CLAUDE.md · knowledge/12-seo/CLAUDE.md · stores/sleep/* (brand, products, angles, competitors) · decisions D-015, D-017, D-018
- **FOUNDATION tasks:** F2-08, L4-06, L5-05

**Definition of done**
- [ ] DRAFT policies: returns (14 days), shipping, privacy (UK GDPR, processors named), cookies, terms of sale, and the dice promotion T&Cs per §2b, with placeholders for company number and address
- [ ] Copy for 4 products + FAQ + about page: spec-led, no health or skin claims, no OEKO-TEX claim until verified
- [ ] SEO keyword map (UK) + metadata for every page + 2 article drafts
- [ ] Waitlist launch email + 3-email welcome series
- [ ] Every file marked DRAFT where legal review is needed

**Prompt**
```
You are agent A7 (legal drafts, copy, SEO) on the Everything-Ecommerce project. Repo: https://github.com/hughbe1/Everything-Eccomerce-, base claude/affectionate-sagan-4fbj8v. Branch: agent/content.
Read CLAUDE.md, knowledge/10-legal-ops/CLAUDE.md (all of it, especially §2b for the dice promotion), knowledge/12-seo/CLAUDE.md, stores/sleep/brand.md, stores/sleep/products.md, stores/sleep/angles.md, stores/sleep/competitors/*, and decisions D-015, D-017 and D-018.
Write markdown into content/ (the storefront renders it). Use {{BRAND_NAME}} instead of a brand name.
1. content/policies/: returns (14 days from delivery, unused, D-018), shipping (Royal Mail Tracked 48 £3.95, free over £50, UK only), privacy (UK GDPR; processors Supabase, Stripe, PayPal, Klaviyo, Resend, Vercel, Railway), cookies, terms of sale, and "Roll a 6" promotion terms meeting every row of §2b (promoter Quiet Space Ltd, with placeholders for company number and registered address). Head each with "DRAFT: needs legal review".
2. content/products/: copy for the Silk Sleep Set, Silk Pillowcase, Eye Mask and Scrunchies. Spec-led (momme, grade, sizes, care). NO health, skin or sleep-improvement claims. No OEKO-TEX claim until the certificate is verified (leave a placeholder).
3. content/pages/: FAQ, about, delivery. All in the brand voice (brand.md §2).
4. content/seo/: UK keyword map (silk pillowcase, mulberry silk, silk eye mask, gifts) with intent and the target page, metadata for every page, and 2 article drafts that are genuinely useful and model competitor structure without copying.
5. content/email/: waitlist launch email + a 3-email welcome series (PECR-compliant, unsubscribe line).
Rules: only content/**; notes and any proposed learnings in handover/notes/content.md; draft PR to claude/affectionate-sagan-4fbj8v.
```

## Owner tasks
- [ ] **F1-02** Verify identity with GOV.UK One Login (20–30 m)
- [ ] **F1-03** Incorporate Quiet Space Ltd at Companies House (£100, SIC 47910) (45 m)
- [ ] **F1-04** Order silk samples from 3 suppliers by express courier (30 m)
- [ ] **F1-05** Business bank account once the certificate arrives (30 m)
- [ ] **F1-06** Create Supabase, Railway, Vercel and Cloudflare accounts (follow A6's OWNER-SETUP.md) (40 m)
- [ ] **F2-01** Decide the brand name, buy the domain, claim handles (by mid week 2) (60 m)
- [ ] **F2-02/03** Stripe and PayPal Business accounts for Quiet Space Ltd (50 m)
- [ ] **F3-03** One legal review of the dice promotion + T&Cs (45 m)
