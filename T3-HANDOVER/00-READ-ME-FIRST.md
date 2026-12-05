# 00 · READ ME FIRST: taking over this project (for Claude Code in T3 Code)

> Written 2026-12-05 by the planning session, for the session that takes the project into the **build phase**.
> You are joining a project that is fully planned and about to be built. Read this folder in order (00 → 04), then work with the owner.

## 1. What you're taking over (30-second version)
- **Owner:** one person in the UK. 20 h/week, ADHD: give small tasks (≤ 45 min), one step at a time, and ask before big decisions.
- **Company:** Quiet Space Ltd (being registered). Each store trades under its own brand name.
- **Niche (new, 2026-12-05):** a **portfolio of wellness stores**: sleep, fitness, daily-ritual/longevity. Strategy in `02-WELLNESS-PORTFOLIO.md`.
- **Store 1:** premium silk sleep store (working name "Evenfall"), Silk Sleep Set £59, "Roll a 6, your order's free" offer.
- **Stack:** Medusa v2 (self-hosted) + Next.js storefront + Supabase Postgres + Railway + Vercel + Stripe + PayPal. Nothing is built yet.
- **Long-term goal:** become a data company selling aggregated, anonymised wellness-ecommerce benchmarks via a paid API. So every order, test and learning must land in our own database.

## 2. Reading order
| # | File | Why |
|---|---|---|
| 1 | `T3-HANDOVER/01-PROGRESS-STATUS.md` | What's done, what's next, what's blocked. **The living status file: update it at the end of every session** |
| 2 | `T3-HANDOVER/02-WELLNESS-PORTFOLIO.md` | Which stores, in what order, why, and the gates |
| 3 | `T3-HANDOVER/03-DECISIONS-AND-OPEN-QUESTIONS.md` | What's decided (don't reopen), what's waiting on the owner, with recommendations |
| 4 | `T3-HANDOVER/04-BUILD-PHASE-PLAN.md` | Architecture, the first build sprint, the agent workstreams |
| 5 | `CLAUDE.md` (root) | The routing table and the 9 repo rules. Load other files only when the task needs them |

Deeper sources, only when needed: `FOUNDATION.md` (3-week plan), `handover/HANDOVER.md` (7 parallel build agents with prompts), `findings/` (what the research, optimiser and marketing agents found), `decisions/DECISIONS.md`, `learnings/LEARNINGS.md`, `knowledge/*/CLAUDE.md`.

## 3. How to work with this owner
1. **Start every session** by reading `01-PROGRESS-STATUS.md` and saying in 3 lines where we are and the next 1–3 tasks.
2. **Ask step by step.** The owner asked for questions one batch at a time, with a recommended option first. Don't make platform, price, offer, brand or legal decisions alone: log them as *Proposed* and ask.
3. **Small tasks.** Owner tasks ≤ 45 min, marked 🧑. Your tasks are marked 🤖. Celebrate finished tasks; the owner works best on visible small wins.
4. **Plain English.** No jargon dumps. Explain any technical choice in one sentence.
5. **Never ask for secrets in chat.** Keys go into provider dashboards or a local `.env` (git-ignored). Commit `.env.example` with names only.

## 4. Session protocol (keeps the repo's memory correct)
- Big decision → a row in `decisions/DECISIONS.md` (next free ID; status Proposed until the owner says yes).
- Any test → `experiments/EXP-###-name.md` + `experiments/REGISTRY.md`. A concluded test → a row in `learnings/LEARNINGS.md`.
- Every price or external fact → dated and sourced, e.g. `£5/mo (vendor site, checked 2026-12-05)`.
- **End of session:** update `01-PROGRESS-STATUS.md` (done / next / blocked), tick `FOUNDATION.md`, commit with a clear message, push.
- Git: work on a branch, open a draft PR. The current default branch is `claude/affectionate-sagan-4fbj8v`. Don't put AI model names in commits or files.

## 5. Non-negotiables (wellness makes these stricter)
- **No health, medical or longevity claims** for products ("improves sleep", "boosts recovery", "anti-ageing" are all out unless legally authorised). Full rules: `knowledge/10-legal-ops/CLAUDE.md` §2 and §2c.
- No fake reviews, counts, timers or "was" prices (DMCC Act). AI-generated people are labelled and never pose as customers.
- Model successful competitors' **strategy**, never their copy, photos or branding.
- The dice-roll promotion follows `knowledge/10-legal-ops` §2b, and gets one legal review before launch.
