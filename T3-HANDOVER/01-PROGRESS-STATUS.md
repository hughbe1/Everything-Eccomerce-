# 01 · PROGRESS STATUS (living file: update at the end of every session)

> Last updated: **2026-12-05** by the planning session. Phase: **end of planning → start of build**.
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

## 2. Not started (the build phase starts here) ⏳
**No application code exists yet.** `store/`, `data/`, `infra/` and `content/` are all still to be created (see `04-BUILD-PHASE-PLAN.md`).

## 3. Next tasks
| # | Task | Who | Time | Source |
|---|---|---|---|---|
| 1 | Verify identity with GOV.UK One Login | 🧑 | 20–30 m | F1-02 |
| 2 | Register Quiet Space Ltd at Companies House (£100, SIC 47910) | 🧑 | 45 m | F1-03 |
| 3 | Order silk samples (3 suppliers, express); add silk hair samples if approved | 🧑 | 30 m | F1-04 |
| 4 | Answer the open questions in `03-…` (launch date, dice dates, camera, brand name) | 🧑 | 15 m | 03 |
| 5 | Scaffold Medusa backend with multi-store sales channels | 🤖 | 1 session | F1-07, A1 |
| 6 | Waitlist page + email capture into Supabase | 🤖 | 1 session | F1-09, A4 |
| 7 | Data schema (analytics + wellness benchmarks foundation) | 🤖 | 1 session | F1-08, A5 |
| 8 | Owner accounts: Supabase, Railway, Vercel, Cloudflare (A6 writes the guide first) | 🧑 | 40 m | F1-06 |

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
- Hosting target ≤ £40/month at launch (D-016; prices to verify).

## 6. Session log (append one line per session)
| Date | Session | Outcome |
|---|---|---|
| 2026-12-02…05 | Planning (cloud) | Everything in §1. Handover to T3 Code build session |
