# 00 — Strategy, Budget & Validation Gates

> Load when: deciding what to do next, where money goes, or whether a store/product moves to the next stage.
> Last reviewed: 2026-12-02

## 1. Core philosophy (the 5 rules)
1. **Prove demand before paying for traffic.** Organic content + a live store + a waitlist/pre-order is cheaper evidence than ads.
2. **Small bets, hard kill rules.** Every test has a budget cap and a pass/fail line written *before* it starts.
3. **Test the cheap things first.** Early on, traffic is too low to A/B test a website (see `07-experimentation`). Test **products, angles and ad creatives** first — they produce signal on small numbers.
4. **Margin first.** A product that can't afford ads (see unit economics below) never gets ads, however much people love it.
5. **Systemise once it works twice.** Something that wins twice becomes a checklist/skill in this repo; automation follows the checklist, never the other way round.

## 2. The business model mix (why three fulfilment types)
| Type | What it is | Upfront cash | Margin | Control over quality/speed | Role |
|---|---|---|---|---|---|
| **Affiliate** | Link to another brand's product, earn commission | £/$0 | Low (typ. 3–20% of sale) | None | Fill out the range, test demand for a category at zero risk |
| **Dropship** | Supplier ships to customer under your store | Low | Medium (aim ≥ 60% gross before ads) | Low–Medium | Test new products before buying stock |
| **Own inventory** (you or a 3PL ship) | You buy stock, ideally branded/private label | High | Highest | Full | Proven winners only — move a product here after it sells |

**The ladder:** Affiliate (is the category wanted?) → Dropship (will people buy it *from us*?) → Own stock/private label (make it faster, better, more profitable).

## 3. Validation gates (a store/product must pass each to unlock the next spend)
| Gate | Stage | Evidence needed to PASS (draft numbers — tune after first tests) | Max spend in stage |
|---|---|---|---|
| **G0 — Paper** | Idea | Product score ≥ 70/100 (`.claude/skills/score-product`), ≥ 2.5× markup possible, supplier sample ordered | ~$0–150 (samples) |
| **G1 — Organic signal** | 🔵 Validating | 20–30 organic posts over 3–4 weeks; at least 1 post with ≥ 3× account's median views; ≥ 100 waitlist/email sign-ups **or** ≥ 5 organic orders | ~$0 ad spend (tools only) |
| **G2 — Paid micro-test** | 🟠 Paid test | $300–600 per product over 7–10 days; ≥ 3 creatives × 2 angles; pass = CPA ≤ break-even CPA *or* clear trend to it (CTR ≥ 1.5%, add-to-cart rate ≥ 6%) | $600 per product, $1,500 per store |
| **G3 — Scale** | 🟢 Scaling | 2+ weeks at blended ROAS ≥ break-even ROAS × 1.3; refund rate < 5%; supply can handle 3× volume | Increase budget max 20–30% every 3–4 days |

Kill rule: fail a gate twice with different angles → mark 🔴, log the learning, move on. No emotional rescues.

**Competitor-proven shortcut (D-008, proposed):** if a product is modelled on a UK competitor with the same product
advertised **≥ 60 days** in Meta Ad Library (strong evidence of profitable demand), G1 can be cut to **2 weeks** of
organic posting, and a **£300-capped** G2 micro-test may start from week 3. Margin rules still apply.
All money in this file is GBP (£); treat $ thresholds above as £ at the same number for simplicity.

## 4. Unit economics (fill these in for every product — the numbers that decide everything)
```
Price (inc. tax if B2C UK/EU)          P
− Tax (VAT/sales tax) portion          T
− Product cost (landed)                C
− Shipping/fulfilment cost             S
− Payment fees (~2.5–3% + fixed)       F
− Expected returns/refunds allowance   R   (apparel: budget 10–25%, sleep: 5–10%)
= Contribution before ads              M

Break-even CPA  = M                    (max you can pay to acquire one order)
Break-even ROAS = P ÷ M                (e.g. P=$100, M=$40 → 2.5)
Target: M ≥ 50% of P for ad-driven products. Below 35% → affiliate or bundle it, don't advertise it alone.
```
AOV boosters to lift M: bundles (sleep kit), free-shipping thresholds, post-purchase upsells.

## 5. Budget plan for the first ~$10k+ (proposal — confirm in `decisions/DECISIONS.md`)
| Bucket | Amount | Released when |
|---|---|---|
| Tools & subscriptions (6 months) | ~$1,500–2,500 | Phase-by-phase (see `tools-and-subscriptions`) |
| Samples, photography props, brand basics | ~$500–1,000 | G0 |
| Paid micro-tests (both stores) | ~$2,000–3,000 | G1 passed per product |
| First inventory order(s) | ~$2,000–4,000 | G2 passed — **never before** |
| Reserve (never touched in first 90 days) | ≥ $2,000 | — |

## 6. Order of operations (why this sequence)
Foundation (accounts, entity, tools) → Research & score products → Build **one** store (Sleep first — clearer
problem/solution, higher AOV, affiliate depth) → Organic content engine → G1 → Paid micro-tests → G2 → Inventory →
Clone the playbook to Apparel. Running two stores at once from day 1 halves focus; stagger by ~4–6 weeks.

## 7. Proven playbook (append wins here — empty until we have data)
| Learning ID | Rule | Evidence |
|---|---|---|
| — | — | — |
