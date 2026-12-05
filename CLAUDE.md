# Everything-Ecommerce — Root Index (always loaded)

> **Read this first, then load ONLY the files for the funnel stage you're working on.**
> 🆕 **New session or taking over the build? Read `T3-HANDOVER/00-READ-ME-FIRST.md` first** (status, portfolio, decisions, build plan).
> This file is the map. It stays short on purpose: every line here costs tokens in every session.

## 1. What this business is
A portfolio of **wellness** ecommerce stores (sleep, fitness, daily ritual/longevity; D-020) on one self-hosted Medusa backend run with as much automation as possible, using Claude for research, content,
customer chat, analytics and decision support. A store only gets paid-ad money **after** it passes a validation gate.

| Store | Folder | One-liner | Status |
|---|---|---|---|
| Sleep (premium sleep products), wellness pillar: rest | `stores/sleep/` | Curated premium sleep shop: own stock + dropship + affiliate | 🟡 Planning → building |
| Studio (pilates/barre accessories), pillar: movement | `stores/studio/` | Store #2 after Sleep G1 (D-021, proposed) | 🟡 Planning |
| Ritual (daily wellness consumable), pillar: ritual/longevity | `T3-HANDOVER/02-WELLNESS-PORTFOLIO.md` | Store #3, after food compliance is costed (D-021, proposed) | 🟡 Idea |
| Apparel (luxury quality, fair price) | `stores/apparel/` | **Parked** (D-021); may return as studio wear | ⏸ Parked |
| New store template | `stores/_template/` | Copy this folder to start any new niche | — |

Status key: 🟡 Planning · 🔵 Validating (organic/no ad spend) · 🟠 Paid test · 🟢 Scaling · 🔴 Killed

### Owner context (confirmed 2026-12-02)
- **Market:** United Kingdom · **Currency:** GBP (£). Vendor prices quoted in $ are labelled as such.
- **Entity:** **Quiet Space Ltd** (D-017), being registered; every store trades under its own brand name.
- **Platform:** **Medusa v2**, self-hosted (Railway + Supabase + Vercel), Stripe + PayPal (D-014, D-016). Shopify is no longer the plan.
- **Long-term goal:** become a data company: sell aggregated, anonymised ecommerce benchmarks via a paid API (`knowledge/08-analytics-dashboards` §4b).
- **Time:** 20 h/week. Plan ~3.5 h/day over 6 days, or the equivalent.
- **Growth channels:** organic social + paid (Meta, TikTok) + **SEO (owner has SEO skills)**.
- **Approach:** model UK stores that already make good revenue, **strategy not assets** (`knowledge/11-competitor-research`).
- **Right now:** working through `FOUNDATION.md` (3 weeks to a live Medusa store). When asked "what's next?", use that file until it's done, then `ROADMAP.md`.

## 2. Routing table — "I'm working on X → read Y"
Load the matching file(s) only. Each folder's `CLAUDE.md` is self-contained.

| If the task is about… | Read | Funnel stage |
|---|---|---|
| **Taking over / current status** | `T3-HANDOVER/` (00 → 04) | All |
| **Current launch plan** | `FOUNDATION.md` (`LAUNCH-WEEK.md` is superseded) | Launch |
| Overall strategy, budget, validation gates, what to do next | `knowledge/00-strategy/CLAUDE.md` + `ROADMAP.md` | All |
| Finding & tearing down successful competitor stores | `knowledge/11-competitor-research/CLAUDE.md` | Pre-launch / ongoing |
| SEO, Google Merchant Center, AI-search visibility | `knowledge/12-seo/CLAUDE.md` | Acquisition (free) |
| Finding / scoring products, niche research | `knowledge/01-product-research/CLAUDE.md` | Pre-launch |
| Suppliers, dropshipping, holding stock, 3PL, affiliate programs | `knowledge/02-sourcing-fulfillment/CLAUDE.md` | Pre-launch / Ops |
| Medusa store build, hosting, integrations, launching a new store | `knowledge/03-store-build/CLAUDE.md` | Build |
| The AI chat assistant on the stores | `knowledge/04-ai-chatbot/CLAUDE.md` | Conversion / Support |
| AI models, UGC, product imagery, organic TikTok/Reels | `knowledge/05-creative-content/CLAUDE.md` | Awareness |
| Meta & TikTok paid ads, ad automation | `knowledge/06-paid-ads/CLAUDE.md` | Acquisition |
| A/B tests (ads, pages, prices), statistics rules | `knowledge/07-experimentation/CLAUDE.md` | All |
| KPIs, dashboards, metric definitions | `knowledge/08-analytics-dashboards/CLAUDE.md` | All |
| Email/SMS, reviews, repeat purchase | `knowledge/09-retention/CLAUDE.md` | Retention |
| Company setup, tax, policies, ad/health/IP compliance | `knowledge/10-legal-ops/CLAUDE.md` | Foundation |
| Which subscriptions/tools to pay for and when | `knowledge/tools-and-subscriptions/CLAUDE.md` | Foundation |
| A specific store | `stores/<store>/CLAUDE.md` | — |
| Logging/looking up a test | `experiments/CLAUDE.md` | — |
| Multi-agent build (who owns what, agent prompts) | `handover/HANDOVER.md` | Build |
| What the research/optimiser/marketing agents found | `findings/README.md` → one file per agent | All |
| What has worked / failed before | `learnings/LEARNINGS.md` | — |
| Why a big decision was made | `decisions/DECISIONS.md` | — |

## 3. Rules for Claude in this repo (self-learning loop)
1. **Check history before recommending.** Before proposing a tactic, grep `learnings/LEARNINGS.md` for the stage/store tag. Proven wins beat fresh ideas; repeated losses are not retried without a new reason.
2. **Every test gets an ID and a file.** Use `experiments/_TEMPLATE.md` → `experiments/EXP-###-short-name.md`. Register it in `experiments/REGISTRY.md`.
3. **Every concluded test produces a learning.** Append one row to `learnings/LEARNINGS.md` (format in that file). If it's a proven win (meets confidence rules in `knowledge/07-experimentation`), also add it to the **"Proven playbook"** section of the relevant stage `CLAUDE.md`.
4. **Every big decision gets logged** in `decisions/DECISIONS.md` (what, why, alternatives, date, revisit-when).
5. **No jargon dumps.** Files hold: decisions, rules, checklists, numbers with dates and sources. If it isn't actionable, it doesn't go in.
6. **Date and source every number.** Prices and platform rules change. Format: `$39/mo (vendor site, checked 2026-12-02)`. Anything older than 6 months is "re-verify".
7. **Stay in the user's lane.** Tasks in `ROADMAP.md` are small (≤45 min). When asked "what next?", give the next 1–3 unchecked tasks, not a lecture.
8. **Compliance is non-negotiable:** no fake reviews/testimonials, AI-generated people are disclosed per platform rules, no health/medical/longevity claims on any wellness product (§2c), no counterfeit/dupe/trademark use in apparel. Details: `knowledge/10-legal-ops/CLAUDE.md`.
9. **Model competitors, never copy their assets** (photos, videos, copy, branding). Details: `knowledge/11-competitor-research/CLAUDE.md`.

## 4. Repo layout
```
CLAUDE.md                ← you are here (index + rules)
T3-HANDOVER/             ← START HERE in a new session: status, portfolio, decisions, build plan
FOUNDATION.md            ← current plan: company + Medusa sleep store live in ~3 weeks
LAUNCH-WEEK.md           ← superseded 6-day Shopify plan (kept for history)
ROADMAP.md               ← the master to-do list, broken into small wins
knowledge/NN-stage/      ← one CLAUDE.md per funnel stage: rules, playbooks, proven wins
stores/<name>/           ← per-store brief, product list, store-specific learnings
experiments/             ← one file per test + REGISTRY.md
learnings/LEARNINGS.md   ← the win/loss ledger (the "memory" of what works)
decisions/DECISIONS.md   ← decision log
.claude/skills/          ← repeatable procedures Claude runs on request (score a product, log a test, weekly review)
```

## 5. Open questions for the owner
- VAT: voluntary registration or not? Owner: decide later (P0-06)
- Sleep store brand name: owner deciding later. Needed by mid week 2 of `FOUNDATION.md`
