# 07 — Experimentation (A/B testing done honestly)

> Load when: designing, running or concluding any test. Log every test in `experiments/`.
> Last reviewed: 2026-12-02

## 1. The uncomfortable truth about small stores
Website A/B tests need a lot of traffic. Example: 2% conversion rate, wanting to detect a 20% relative lift
(2.0% → 2.4%) at 95% confidence / 80% power needs **≈ 21,000 visitors per variant** (~42k total).
At 500 sessions/day that's ~3 months for ONE test. So:

| Traffic level | What to test | How |
|---|---|---|
| < 300 sessions/day | Products, angles, hooks, ad creatives, offers | Ad platforms (they split traffic for you); organic posts |
| 300–1,000/day | Big, bold page changes only (new hero, new offer, bundle vs single) | Sequential tests with caution; look for ≥ 30% effects |
| ≥ 1,000/day | Page layouts, pricing, shipping thresholds | Shoplift (theme) / Intelligems (price/offer), ~$99+/mo |

## 2. Test-design rules (apply every time)
1. **One hypothesis, written first:** "If we [change], then [metric] will [rise/fall] because [reason from data]."
2. **Primary metric chosen before launch** (e.g. CPA, CVR, AOV). Secondary metrics only explain, never decide.
3. **Sample size / budget and stop date fixed before launch.** No peeking-and-stopping when it looks good.
4. Run ≥ 7 days (covers weekday/weekend cycles).
5. Change one variable (or clearly label a "big bundle" test).
6. Outcome labels: ✅ Win (significant, ≥ 95%) · 🟨 Directional (80–95% or small sample) · ❌ Loss · ⚪ Inconclusive.
7. Only ✅ Wins go into a stage's **Proven playbook**. 🟨 go to LEARNINGS as "retest".

## 3. Prioritising tests: ICE score
Impact (1–10) × Confidence (1–10) × Ease (1–10) ÷ 10 → run highest first. Keep the backlog in `experiments/REGISTRY.md`.

## 4. Test backlog ideas (seed list — score with ICE before running)
- Sleep: "cooler sleep" vs "hotel luxury" vs "better mornings" angle · bundle (pillow+case+mask) vs single · 30-night trial messaging vs none · free-shipping threshold level.
- Apparel: "same mill as luxury brands" vs "cost breakdown transparency" angle · AI model vs real model vs flat-lay imagery · size-guide placement.
- Chatbot: Haiku vs Sonnet · proactive greeting vs passive · quiz flow vs open chat.
- Email: welcome offer % vs free gift.

## 5. Proven playbook (append wins here)
| Learning ID | Rule | Evidence |
|---|---|---|
| — | — | — |
