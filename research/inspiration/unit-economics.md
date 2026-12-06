# Unit economics, break-even ROAS and max CPA: top 5 products + typical basket

> Agent A8, 2026-12-06. Same cost model as `suppliers.md` §4, now with low / mid / high supplier quotes. All figures are **estimates** until real quotes and samples arrive (F1-04).
> Feeds the future ROAS model (A5). Recompute it once quotes are in, using the formulas in §1.

## 1. Formulas (so anyone can recompute)
- **Landed cost (L)** = (FOB in USD × FX + freight per unit) × (1 + duty) × (1 + import VAT)
  - FX = 0.79 £/$ (assumption)
  - duty = 0.12 (worst-case assumption; the woven-silk code is unverified)
  - import VAT = 0.20, a real cost while we're not VAT-registered
- **Own-store contribution after dice (C)** = P − L − ship − (0.02 P + £0.25) − 0.05 P (returns) − P/6 (dice, D-015)
- **Break-even ROAS** = P ÷ C. That is the revenue each £1 of ad spend must bring back for the first order to break even.
- **Max CPA** = C. That is the most we can pay in ads per first order before losing money on it.
- **TikTok Shop contribution** = P − L − ship − 0.09 P (commission) − 0.15 P (creator commission, assumed) − £0.50 (self-ship fee) − 0.05 P (returns). No dice there (D-031). TikTok ads on top of the creator cut would need their own break-even.

## 2. Results
| Product | Price | FOB (USD) low / mid / high | Landed £ low / mid / high | Own-store contribution after dice £ (= max CPA) low / mid / high | **Break-even ROAS** low / mid / high | TikTok Shop contribution £ low / mid / high |
|---|---|---|---|---|---|---|
| Silk heatless curler set | £25 | 1.20 / 3.60 / 6.00 | 1.68 / 4.23 / 6.77 | 15.16 / **12.61** / 10.06 | 1.65 / **1.98** / 2.49 | 13.57 / 11.02 / 8.48 |
| Contoured silk eye mask | £24 | 3.00 / 4.50 / 6.00 (unverified) | 3.59 / 5.18 / 6.77 | 12.98 / **11.39** / 9.80 | 1.85 / **2.11** / 2.45 | 11.45 / 9.86 / 8.27 |
| Silk bonnet | £29 | 3.00 / 4.50 / 6.00 (unverified) | 3.72 / 5.32 / 6.91 | 16.16 / **14.57** / 12.98 | 1.79 / **1.99** / 2.23 | 14.37 / 12.77 / 11.18 |
| Silk Sleep Set | £59 | 17.90 / 20.72 / 23.53 | 21.02 / 24.01 / 27.00 | 20.27 / **17.28** / 14.29 | 2.91 / **3.42** / 4.13 | 16.87 / 13.88 / 10.89 |
| Pillowcase Pair | £69 | 19.60 / 24.00 / 28.40 | 22.83 / 27.50 / 32.17 | 26.09 / **21.42** / 16.75 | 2.64 / **3.22** / 4.12 | 22.16 / 17.49 / 12.82 |
| **Typical basket: set + £29 add-on** (£88; shipping £4.00) | £88 | set + case $9.30–13.20 | 31.97 / 37.03 / 42.09 | 30.95 / **25.89** / 20.83 | 2.84 / **3.40** / 4.22 | — (add-on is own-store only) |
| Same basket **without the dice** (for comparison) | £88 | — | same | 45.62 / 40.56 / 35.50 | 1.93 / 2.17 / 2.48 | — |

## 3. What this means for ad spend (compare with `benchmarks.md`)
1. **Typical first-purchase ROAS on Meta for DTC brands is about 1.0–1.5.** Examples:
   - median 1.53 over 79 DTC brands
   - 1.00 for 17 health and wellness brands
   - Triple Whale's health and wellness median 1.44

   All are vendor or agency data (`benchmarks.md`). Our break-even on the set or the basket is **2.9–4.2 with the dice**, so paid traffic to the set loses money on the first order unless repeat purchases or the add-on make up the gap.
2. **Small silk-hair and mask products break even at about 2.0 ROAS.** That's closer to what's achievable, so they're the safer first paid tests (D-008 £300 cap).
3. **The dice costs ~£14.70 on an £88 basket.** It lifts break-even ROAS from ~2.2 to ~3.4 (mid). The EXP planned after 200 orders (D-015) must check that the dice lifts conversion by at least as much as it costs. Rough rule: conversion must rise by ≥ 57% at mid costs (3.40 ÷ 2.17 = 1.57) for paid traffic to the basket to earn the same.
4. **Biggest lever: supplier price.** Moving the set from high to low quote cuts break-even ROAS from 4.1 to 2.9. Negotiate before scaling anything.

## 4. Inputs to replace when real data arrives
| Input | Now | Replace with |
|---|---|---|
| FOB prices | Listing ranges (`suppliers.md` §3) | Written quotes at 50/100/200 |
| Freight per unit | £0.30–1.50 assumed | Real courier invoice ÷ units |
| Duty | 12% worst case | UK Trade Tariff rate for the confirmed code (owner check 6) |
| Returns | 5% | Our own return rate after 50 orders; no UK silk benchmark found (`benchmarks.md`) |
| Payment fees | 2% + 25p | Stripe UK actual (card mix) |
| Dice cost | P/6 | Real roll log (sixes ÷ orders × refunded value) |
| Creator commission | 15% | Rate we set in TikTok Seller Center |
