# 04 · BUILD PHASE PLAN: from plans to a live store

> For the T3 Code session. Detailed task list: `FOUNDATION.md` (F-tasks). Paste-ready briefs for 7 parallel agents: `handover/HANDOVER.md` (A1–A7).
> **Update to those briefs (2026-12-05):** they were written for Sleep only. Apply the multi-store changes in §3 below when you run them.

## 1. Before writing code (check with the owner, ≤ 15 min)
- [ ] Node **≥ 22.22** installed (Medusa 2.23.2 requires it; checked on npm 2026-12-04), plus Docker (local Postgres + Redis) and git with GitHub access to this repo.
- [ ] Decide how to run agents. **Option A (recommended for 20 h/week):** one T3 thread works through A1 → A4 → A5 → A2 → A3 in order. **Option B:** parallel threads, one per agent, each in its own git worktree (`handover/HANDOVER.md` explains).
- [ ] Questions 1–2 in `03-…` §3 answered (launch date, dice dates); they affect copy and config.

## 2. Target repo layout (none of this exists yet)
```
store/
  backend/        Medusa v2: products, carts, orders, sales channels (sleep, studio, ritual), dice-roll module
  storefront/     Next.js, one codebase themed per brand (brands/<store>.ts holds tokens, name, logo)
  waitlist/       One-page waitlist (can become a route inside storefront later)
  docker-compose.yml
data/             SQL migrations (analytics schema), importer for the markdown ledgers, privacy rules, API design
infra/            Deploy configs, costs (dated), owner set-up guide, env var names, domain checklist
content/          Policies, promotion T&Cs, product copy, SEO pages (markdown the storefront renders)
.github/workflows CI: typecheck, lint, test
```

## 3. Multi-store changes to the agent briefs (wellness portfolio, D-020)
| Agent | Change |
|---|---|
| A1 Backend | Create sales channels `sleep` (active), `studio` and `ritual` (inactive placeholders). Product tags include `pillar` (rest / movement / ritual). Seed only Sleep products. Add a B2B customer group + price list stub (Studio sells to studios) |
| A3 Storefront | Brand config per store (`brands/sleep.ts`): name token, colours, fonts, logo, copy. No brand values hard-coded in components. One deploy per brand later |
| A5 Data | Every analytics row has `store_id` and `pillar`. Benchmarks are designed as "UK wellness DTC". Add a `subscriptions` table design (Ritual later; design only) |
| A7 Content | Policies and the privacy notice name Quiet Space Ltd as running several wellness brands, and say how group marketing consent works. Health-claim rules from `knowledge/10-legal-ops` §2c |
| A4, A2, A6 | No change. A2's dice roll must work per sales channel (on/off and dates per store) |

## 4. Sprint 1 (week 1): definition of done
1. `store/backend` runs locally with one command; Sleep products seeded (UK, GBP, 0% tax because not VAT-registered); Stripe test checkout works.
2. Waitlist page deployed (temporary Vercel URL is fine until the brand name exists), saving consented emails to Supabase.
3. `data/` migrations applied to a Supabase dev database; the ledger importer loads DECISIONS, LEARNINGS and REGISTRY.
4. CI green on the PRs.
5. `01-PROGRESS-STATUS.md` updated, `FOUNDATION.md` ticked, PRs merged.

## 5. Sprints 2–3
- **Sprint 2:**
  - storefront from the prototype (`mockups/sleep-store/index.html`)
  - PayPal + the dice-roll module with automatic refunds
  - order emails
  - policies
  - phone review with the owner
- **Sprint 3:**
  - production deploy
  - tracking (with consent)
  - Merchant Center feed
  - legal review of the dice promotion
  - real test orders
  - launch to the waitlist

Detail: `FOUNDATION.md` weeks 2–3.

## 6. After launch (don't build these early)
- AI shopping assistant (Claude API, `knowledge/04-ai-chatbot`)
- Dashboards on our own database
- Review engine (real reviews only)
- 5 drafted A/B tests once traffic allows (`handover/notes/optimizer.md`)
- Store #2 (Studio) only after Sleep passes G1
