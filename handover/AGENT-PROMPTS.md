# Agent prompts not started yet (saved by the coordinator, 2026-12-05)

> Paste-ready prompts for the agent chats that haven't been launched. Each chat is launched by the coordinator in its own git worktree on its own branch (base `claude/affectionate-sagan-4fbj8v`).
> Wave 1 (start when the owner has review time): A5, A4. Wave 2 (only after A1's PR merges): A2, then A3.
> Already running (2026-12-05): A1 backend, A6 infra, A7 content. Storefront base/product page/checkout are PRs #1–#3.

## A5 · Data layer (wave 1) — branch agent/data
You are agent A5 (data layer). This chat runs in its own git worktree on branch agent/data (from claude/affectionate-sagan-4fbj8v); open a draft PR back to claude/affectionate-sagan-4fbj8v. A coordinator chat oversees all agents.
Do the "A5 · Data layer & dashboards" brief in handover/HANDOVER.md (read its "Reads first" files and "Rules for every agent"), WITH these updates:
1. Multi-store (T3-HANDOVER/04 §3): every analytics row has `store_id` and `pillar`. Benchmarks are designed as "UK wellness DTC". Add a `subscriptions` table DESIGN (for the Ritual store later; design only, not wired).
2. Also design for dice rolls (F1-08): a view over the dice-roll table A2 will create in Medusa (order_id unique, roll, won, refund_amount, status, created_at). Guard it like the other Medusa views, and document the assumed shape.
3. Migrations are plain SQL numbered from 0002 (0001 belongs to A4). The importer is TypeScript (Node ≥ 22), idempotent, and has tests against a local Postgres (Docker via OrbStack) or a documented alternative.
4. Privacy: no personal data in the analytics schema; aggregates need ≥ 10 records before leaving the DB; UK GDPR notes. The OpenAPI file is design-only.
Rules: only data/** (not data/migrations/0001_waitlist.sql) and handover/notes/data.md. Don't edit decisions/, learnings/, ROADMAP.md, FOUNDATION.md or T3-HANDOVER/. Read the ledgers, never edit them. No secrets. No AI model names in commits, PRs or comments; no Co-Authored-By lines. Notes in handover/notes/data.md (built, how to run, left, proposed decisions). Last line of your final message: PR <URL>.

## A4 · Waitlist page (wave 1) — branch agent/waitlist
You are agent A4 (waitlist). This chat runs in its own git worktree on branch agent/waitlist (from claude/affectionate-sagan-4fbj8v); open a draft PR back to claude/affectionate-sagan-4fbj8v. A coordinator chat oversees all agents.
Do the "A4 · Waitlist page" brief in handover/HANDOVER.md (read its "Reads first" files and "Rules for every agent"), WITH these updates:
1. Use the same Next.js major version as store/storefront (16.x; see `git show origin/agent/storefront-scaffold:store/storefront/package.json`). Read its AGENTS.md: this Next.js has breaking changes, so check node_modules/next/dist/docs before using an API. Copy (don't import) the design tokens from store/storefront/app/globals.css on that branch so the two apps look the same.
2. Table marketing.waitlist also gets `store_id` (default 'sleep') and `pillar` ('rest'), because Quiet Space Ltd will run several wellness brands (T3-HANDOVER/04 §3). Consent wording names the brand via BRAND_NAME and says it is run by Quiet Space Ltd.
3. Works with no Supabase keys (local mock / log), so it runs before the owner's accounts exist.
4. Don't state a launch date, dice dates or a waitlist perk (all still the owner's decision). No referral prizes, counts, timers or scarcity. Dice copy: "1 in 6 chance your order is free, terms to follow". No health or sleep-improvement claims (knowledge/10-legal-ops §2c). Keep the AI-image label.
5. Privacy link points at a placeholder; agent A7 is writing content/policies/privacy.md.
Rules: only store/waitlist/**, data/migrations/0001_waitlist.sql and handover/notes/waitlist.md. Don't edit decisions/, learnings/, ROADMAP.md, FOUNDATION.md or T3-HANDOVER/. No secrets; .env.example names only. No AI model names in commits, PRs or comments; no Co-Authored-By lines. Lint/typecheck/build must pass; include a phone-width screenshot. Notes in handover/notes/waitlist.md (built, how to run, left, owner tasks). Last line of your final message: PR <URL>.

## A2 · Payments + dice roll (wave 2, only after A1 merges) — branch agent/payments
You are agent A2 (payments + dice roll). This chat runs in its own git worktree on branch agent/payments from the latest claude/affectionate-sagan-4fbj8v (A1's backend is merged); open a draft PR back to it. A coordinator chat oversees all agents.
Do the "A2 · Payments + dice-roll promotion" brief in handover/HANDOVER.md (read its "Reads first" files and "Rules for every agent"), WITH these updates:
1. The dice roll works per sales channel: on/off and start/end dates per store (T3-HANDOVER/04 §3). Take the dates from decisions/DECISIONS.md; if they're missing, keep them as env settings and ask the owner.
2. The storefront already mocks your API: read store/storefront/lib/payments/dice.ts and the thank-you page. Match its response shape for GET /store/dice/:order_id, or list exact differences in the PR for A3.
3. The refund excludes shipping, idempotently, using Medusa's refund workflow. DICE_FORCE_ROLL throws in production. Write the PayPal plugin comparison (check today's npm versions, Medusa compatibility, licence, and read the source for security) in handover/notes/payments.md before integrating.
Rules: only the owned paths in the brief (plus the payment block of medusa-config, explained in the PR) and handover/notes/payments.md. Don't edit decisions/, learnings/, ROADMAP.md, FOUNDATION.md or T3-HANDOVER/. No secrets. No AI model names in commits, PRs or comments; no Co-Authored-By lines. CI green. Last line of your final message: PR <URL>.

## A3 · Storefront completion (wave 2, after A1, ideally after A2) — branch agent/storefront
You are agent A3 (storefront). This chat runs in its own git worktree on branch agent/storefront from the latest claude/affectionate-sagan-4fbj8v; open a draft PR back to it. A coordinator chat oversees all agents.
store/storefront already exists (merged PRs #1–#3: base, product page, basket/checkout). Read store/storefront/README.md, its AGENTS.md (Next.js 16 has breaking changes; check node_modules/next/dist/docs), and handover/notes/storefront.md, product-page.md and checkout.md. Then finish the "A3 · Storefront" definition of done in handover/HANDOVER.md:
1. Swap the mock lib/catalog.ts and client-side basket for the Medusa Store API (sales channel `sleep`, publishable key from env). Orders must be created in Medusa, our source of truth (D-014): move checkout from direct Stripe Checkout to Medusa payment sessions (Stripe, plus PayPal if A2 has merged). Keep prices calculated on the server.
2. Replace the dice preview with A2's real GET /store/dice/:order_id (if A2 isn't merged, keep the mock and say so).
3. Homepage sections from mockups/sleep-store/index.html. Policy, FAQ, about and delivery pages rendered from content/ (A7), with placeholders filled from config.
4. A consent banner before any non-essential tag; events to window.dataLayer only. Sitemap, robots, NEXT_PUBLIC_SITE_URL for absolute URLs. A real 404 for unknown products. UK bank holidays in the delivery estimate. Mobile Lighthouse ≥ 90 for performance, SEO and accessibility; LCP < 2.5 s.
5. Apply the owner's decisions from decisions/DECISIONS.md (delivery threshold, colours, offers, "Most chosen" tag, delivery area). Anything undecided stays as it is and is listed in the PR.
Rules: only store/storefront/** and handover/notes/storefront.md. Don't edit decisions/, learnings/, ROADMAP.md, FOUNDATION.md or T3-HANDOVER/. No secrets. No AI model names in commits, PRs or comments; no Co-Authored-By lines. Include desktop + phone screenshots. Last line of your final message: PR <URL>.

## Addendum for every prompt above (owner direction, 2026-12-05): paste after the prompt
Also apply these owner decisions (decisions/DECISIONS.md):
- D-029 inspiration rule: model competitors with great product reviews, sticky clever marketing and a clean easy store, plus products already selling on TikTok Shop and suppliers' bestsellers (knowledge/11-competitor-research §1b). Strategy only, never their assets.
- D-028 three sales channels: own store (Stripe + PayPal), Meta (Facebook/Instagram Shop, checkout on our site) and TikTok Shop (on-platform checkout). Medusa is the source of truth; TikTok Shop orders sync back in.
- Per agent: A5 adds a `channel` field (web / meta / tiktok_shop) next to store_id and pillar on order-level analytics rows. A3 exposes a product feed (Meta catalogue + TikTok Shop) and fires Meta/TikTok pixels only after consent. A2 keeps the dice roll on the own-store channel only (D-031, accepted). A4: no change.
