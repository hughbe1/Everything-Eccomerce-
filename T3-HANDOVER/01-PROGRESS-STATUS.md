# 01 · PROGRESS STATUS (living file: update at the end of every session)

> Last updated: **2026-12-05** by the coordinator chat (the only chat that edits this file). Phase: **build, week 1 (Foundation)**.
> Phase map: Planning ✅ → **Foundation build (3 weeks, `FOUNDATION.md`)** ⏳ → Soft launch (organic, waitlist) → G1 validation → paid micro-test → store #2.

## 1. Done ✅
| Area | What exists | Where |
|---|---|---|
| Knowledge base | One CLAUDE.md per funnel stage (strategy, product research, sourcing, build, chatbot, creative, ads, experiments, analytics, retention, legal, competitor research, SEO, tools) | `knowledge/` |
| Self-learning system | Decision log D-001…D-021, learnings L-001…L-009, experiment template + registry, 3 skills (score-product, log-experiment, weekly-review) | `decisions/`, `learnings/`, `experiments/`, `.claude/skills/` |
| Sleep store plan | Positioning, 12 scored products, unit economics, brand guide, angles + scripts, competitor landscape, Reformed teardown | `stores/sleep/` |
| Prototype | Clickable homepage, product page and AI-assistant demo with AI mock-up photos, optimised over 4 rounds against competitors | `mockups/sleep-store/index.html` (+ `img/`) |
| Platform decision | Medusa v2 self-hosted, Stripe + PayPal; stack written up | `knowledge/03-store-build/CLAUDE.md` §1–1b |
| Legal groundwork | UK rules, dice-roll promotion rules, wellness/health-claims rules | `knowledge/10-legal-ops/CLAUDE.md` §2, §2b, §2c |
| Build plan | 3-week foundation plan; 7 parallel build-agent briefs with paste-ready prompts | `FOUNDATION.md`, `handover/HANDOVER.md` (+ PDF) |
| Research | 18 store ideas scored, top-5 teardowns, sleep gap analysis | `research/store-ideas/`, `findings/03-…` |
| Marketing drafts | 3 funnels, 4-week calendar, 12 build-in-public posts, 15 brand scripts, 7 emails | `marketing/`, `findings/02-…` |
| Optimisation | 13 concepts scored against competitors; 5 real A/B tests drafted for launch | `stores/sleep/optimization/`, `findings/01-…` |
| Portfolio focus | Wellness niche: sleep → studio (fitness) → daily ritual | `02-WELLNESS-PORTFOLIO.md`, D-020/D-021 |

## 2. Build in progress ⏳
### Open pull requests (draft, not merged)
| PR | What | Branch → base | State |
|---|---|---|---|
| #1 | Storefront base (Next.js 16, design tokens, layout) | agent/storefront-scaffold → claude/affectionate-sagan-4fbj8v | Draft, waiting for owner OK to merge first |
| #2 | Product page `/products/[handle]` | agent/product-page → agent/storefront-scaffold | Draft; retarget to main branch after #1 merges |
| #3 | Basket, checkout, thank-you (Stripe test mode, dice preview mocked) | agent/checkout → agent/storefront-scaffold | Draft; retarget after #1 merges |
#2 + #3 were test-merged together locally: no conflicts; lint, typecheck and build pass. No CI yet (A6 adds it).
Merge order: #1 → #2, #3 → A7, A5, A6, A4 (when ready) → A1 → A2 → A3. Only with the owner's yes.

### Agent chats
| Agent | Branch | Status (2026-12-05) |
|---|---|---|
| Coordinator | claude/affectionate-sagan-4fbj8v | Running: reviews, merges (with owner OK), keeps this file current |
| A1 Backend (Medusa) | agent/backend | Running. Docker available (OrbStack) |
| A6 Infra, CI & costs | agent/infra | Running |
| A7 Content, legal & SEO | agent/content | Running |
| A5 Data layer | agent/data | Not started (wave 1, when owner has review time) |
| A4 Waitlist | agent/waitlist | Not started (wave 1, when owner has review time) |
| A8 Inspiration research | agent/research | Running (started 2026-12-05): well-reviewed UK wellness competitors, TikTok Shop sleep bestsellers, suppliers behind them |
| A2 Payments + dice | agent/payments | Not started (wave 2, after A1 merges) |
| A3 Storefront completion | agent/storefront | Not started (wave 2, after A1, ideally after A2) |
Prompts for the not-started agents: `handover/AGENT-PROMPTS.md`.

## 3. Next tasks
| # | Task | Who | Time | Source |
|---|---|---|---|---|
| 1 | ✅ Open OrbStack once (done 2026-12-05; Docker works) | 🧑 | 5 m | A1 |
| 2 | Merge storefront PRs #1, #2, #3 (say yes, coordinator merges) | 🧑 | 5 m | — |
| 3 | Verify identity with GOV.UK One Login | 🧑 | 20–30 m | F1-02 |
| 4 | Register Quiet Space Ltd at Companies House (£100, SIC 47910) | 🧑 | 45 m | F1-03 |
| 5 | Order silk samples (3 suppliers, express) | 🧑 | 30 m | F1-04 |
| 6 | Pick dice promotion start/end dates (needed before 17 Dec) | 🧑 | 5 m | 03 §3 |
| 7 | Before launch: back the "Most chosen" tag with data or reword it (D-027 compliance flag) | 🧑 | 5 m | D-027 |
| 8 | Owner accounts: Supabase, Railway, Vercel, Cloudflare (after A6's guide) | 🧑 | 40 m | F1-06 |
| 9 | Create marketing accounts together with the coordinator: Meta Business portfolio + Page + Instagram, TikTok Business Center + TikTok Shop Seller Center. **After** the brand name (handles) and company registration (TikTok Shop needs Companies House details + business bank account) | 🧑 + 🤖 | 45 m | D-028 |
| 10 | By ~2 Jan 2027 (OrbStack trial ends): pay OrbStack Pro ($8/mo) or switch to a free alternative (A6 recommends) | 🧑 | 15 m | OrbStack licence |
| 11 | Later: AI video ads with Higgsfield, once suppliers, products, volumes and distribution are set | 🧑 + 🤖 | — | D-030 |

## 4. Blocked / waiting
| Blocker | Blocks | Unblocked by |
|---|---|---|
| Company not registered | Stripe, PayPal, bank account | F1-03 |
| Brand name not chosen (owner deferred) | Domain, waitlist SEO, handles, email domain | Owner, **by mid week 2**; build with the `BRAND_NAME` token until then |
| No samples | Real photos, verified specs, OEKO-TEX claim | F1-04 |
| Competitor ad longevity unverified (Meta Ad Library blocked in cloud sessions) | Paid tests (D-008) | Owner browser checks (`findings/03-…` §6) |

## 5. Numbers to remember (dated)
- Silk Sleep Set £59, estimated contribution ≈ £35 before the roll; the dice roll costs ≈ £9.80/order on average → ≈ £25 (`stores/sleep/products.md`, 2026-12-04).
- Cheap UK silk exists: Quince 22 momme pillowcase £30, set £50 (search results, checked 2026-12-04). We compete on gift-readiness, UK stock, specs and the roll, not price.
- Hosting target ≤ £40/month at launch (D-016); now Hetzner from day 1 (D-032), prices to verify.
- OrbStack: Pro trial started 2026-12-05; no card, no auto-charge; drops to Free (personal use only) after 30 days. Business use needs Pro at $8/user/mo or a free alternative (docs.orbstack.dev/licensing, checked 2026-12-05).

## 6. Session log (append one line per session)
| Date | Session | Outcome |
|---|---|---|
| 2026-12-02…05 | Planning (cloud) | Everything in §1. Handover to T3 Code build session |
| 2026-12-05 | Coordinator (T3) | Took over oversight. A1, A6, A7 running; PRs #1–#3 open (draft). Saved not-started prompts to `handover/AGENT-PROMPTS.md`. Owner decided D-022…D-027 (£35 free delivery, 4 colours, £69 pair + £29 add-on, launch 5 Jan 2027, whole UK + islands, keep "Most chosen" with a compliance flag); sent to A1 and A7. Dice dates deferred |
| 2026-12-05 | Coordinator (T3) | Owner direction: sell on own store + Meta + TikTok Shop (D-028); model well-reviewed, sticky, clean competitors and TikTok Shop bestsellers (D-029); Higgsfield video-ad guide saved and parked (D-030); dice on own store only proposed (D-031). Agents briefed |
| 2026-12-05 | Coordinator (T3) | Owner accepted D-031 (dice on own store only). Started A8 inspiration research (agent/research) |
| 2026-12-05 | Coordinator (T3) | OrbStack set up (Docker). Owner chose Hetzner hosting from day 1 (D-032); A6 told to redo the deploy plan and cost sheet |
