---
name: weekly-review
description: Run the weekly business review - pull/accept the week's numbers, compare against KPI targets, log learnings, update roadmap progress and output the next week's top 3 priorities. Use when the user says weekly review, "how did we do", or "what should I focus on".
---

# Weekly review (keep output short — ADHD-friendly)

1. Read `knowledge/08-analytics-dashboards/CLAUDE.md` (KPI definitions + targets) and the store status table in root `CLAUDE.md`.
2. Get the week's data: Shopify (orders, sessions, CVR, AOV, refunds), ad platforms (spend, CPA, CTR), email, affiliate, chatbot. Use connected tools/APIs if available; otherwise ask the user for exports/screenshots.
3. Produce a scorecard: each KPI → value, vs last week, 🟢/🟡/🔴 vs target.
4. For each 🔴: name the likely cause and the stage file that fixes it.
5. Check `experiments/REGISTRY.md`: conclude any test past its stop date (use `log-experiment`).
6. Gate check: does any product/store now pass or fail a gate (`knowledge/00-strategy` §3)? Propose status change; log in `decisions/DECISIONS.md` if accepted.
7. Tick completed tasks in `ROADMAP.md`; count wins this week (celebrate them).
8. First week of month: run the subscription audit (`knowledge/tools-and-subscriptions` §4).
9. Output, max 15 lines: 🏆 wins this week · 📊 scorecard summary · 🔴 one biggest problem · ✅ **next week's top 3 tasks** (IDs from ROADMAP).
