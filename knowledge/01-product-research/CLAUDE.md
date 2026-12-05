# 01 — Product Research & Selection

> Load when: finding products, scoring them, picking what to test next.
> Skill to run: `.claude/skills/score-product/SKILL.md`
> Last reviewed: 2026-12-02

## 1. What makes a good product for THIS business
- Solves a felt problem or a strong desire (sleep: "I wake up hot", "my partner snores"; apparel: "I want cashmere that doesn't pill, at a fair price").
- **Demonstrable on video in 3 seconds** (before/after, texture close-up, transformation) → cheap organic + ad testing.
- Price $40–200 (enough margin to pay for ads; low enough for an impulse-ish buy). Bundles can go higher.
- Not easily found cheaper on Amazon under the same name (or we add value: bundle, curation, branding, guarantee).
- Light, non-fragile, few sizes (sizes = returns; apparel must budget for this).
- Repeat purchase or accessory potential (pillowcase → refills, sprays, eye masks).
- Low compliance risk: no ingestibles/supplements (melatonin etc.) and no medical device claims at first.

## 2. Scoring rubric (100 points) — used by the `score-product` skill
| Criterion | Weight | 0 = | Max = |
|---|---|---|---|
| Problem/desire strength | 15 | "nice to have" | urgent pain/strong identity desire |
| Demo-ability on video | 15 | static, boring | visible wow in < 3 s |
| Gross margin before ads | 20 | < 40% | ≥ 70% |
| Market demand evidence | 15 | no search/social signal | rising Google Trends + TikTok/Amazon reviews volume |
| Competition/differentiation | 10 | identical item everywhere at lower price | can bundle/brand/upgrade |
| Fulfilment simplicity | 10 | fragile, heavy, many sizes | small, light, one size |
| Compliance risk (inverse) | 10 | medical/IP/safety risk | none |
| Repeat/upsell potential | 5 | one-off | consumable or natural add-ons |
Thresholds: ≥ 70 test it · 55–69 affiliate-only or park · < 55 drop.

## 3. Research sources (free first)
| Source | Use it for | Cost |
|---|---|---|
| TikTok search + TikTok Creative Center (top ads/products) | What's already being bought; ad angles | Free |
| Meta Ad Library | Who's running ads and for how long (long-running = profitable) | Free |
| Amazon best sellers + 1–3★ reviews | Demand + **complaints = our product improvement brief** | Free |
| Google Trends | Seasonality & trend direction (sleep peaks Jan & autumn clock change) | Free |
| Reddit (r/sleep, r/BuyItForLife, r/malefashionadvice, r/femalefashionadvice) | Real language customers use → ad copy | Free |
| TikTok Shop UK bestsellers (in-app Shop tab, creator videos with sales counts; analytics tools such as Kalodata/FastMoss, price to verify) | Products already selling on TikTok Shop: proven demand + what creators say works (D-029) | Free / paid tools |
| Supplier catalogues (CJ, Spocket, Alibaba, Faire) + suppliers' own bestseller/"hot" lists | Cost, MOQ, shipping times; what other sellers already reorder | Free to browse |
| Paid tools (e.g. product spy tools) | Only if free sources stall — not in Phase 0 | $30–100/mo |

## 4. How Claude helps here (automation)
- Weekly: Claude runs a research sweep (web search) per store → candidate list into `stores/<store>/products.md` with scores.
- Claude mines review text (pasted or exported) → pain points table → feeds ad angles (`05-creative-content`).
- Claude never marks a product "validated" — only gates in `00-strategy` do that.

## 5. Proven playbook (append wins here)
| Learning ID | Rule | Evidence |
|---|---|---|
| — | — | — |
