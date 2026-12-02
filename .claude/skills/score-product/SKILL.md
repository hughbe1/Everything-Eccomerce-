---
name: score-product
description: Score a candidate product (0-100) for one of our stores using the rubric in knowledge/01-product-research, compute unit economics, and record it in stores/<store>/products.md. Use when the user asks to evaluate, compare or shortlist products.
---

# Score a product

1. Read `knowledge/01-product-research/CLAUDE.md` (rubric, §2) and `knowledge/00-strategy/CLAUDE.md` (unit economics, §4).
2. Grep `learnings/LEARNINGS.md` for `store:<store>` and `stage:product` — apply any past lessons.
3. Gather evidence (web search where needed): price range on market, supplier cost + shipping time, Amazon review count and top complaints, Google Trends direction, TikTok/Meta Ad Library presence, compliance risks.
4. Score each rubric criterion with a one-line justification. Total out of 100.
5. Compute: contribution margin, break-even CPA, break-even ROAS. Flag if contribution < 35% of price.
6. Verdict: ≥70 test · 55–69 affiliate/park · <55 drop. Recommend fulfilment model (affiliate / dropship / own stock).
7. Append to `stores/<store>/products.md` (create with a table header if missing):
   `| Product | Score | Price | Landed cost | Contribution % | BE ROAS | Model | Verdict | Date | Notes/sources |`
8. Report to the user in ≤ 8 lines: score, verdict, the 2 biggest risks, the next small task.
