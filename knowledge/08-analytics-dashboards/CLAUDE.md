# 08 — Analytics & Dashboards

> Load when: defining metrics, building/reading dashboards, weekly reviews.
> Last reviewed: 2026-12-02

## 1. Dashboard philosophy (easy to read, built to act)
- **One screen, three questions:** Are we making money? Where is it leaking? What should we do next?
- Every number shows: value · vs last period · traffic-light vs target. Max ~12 numbers on the main view.
- Each red light links to the stage file that fixes it (e.g. low ATC → `03-store-build` product page checklist).

## 2. KPI definitions (single source of truth — use these exact formulas everywhere)
| KPI | Formula | Healthy start target* |
|---|---|---|
| Revenue | Gross sales − discounts − refunds | — |
| Contribution margin | Revenue − COGS − shipping − fees − ad spend | > 0 by week 6 of paid |
| MER (blended ROAS) | Total revenue ÷ total ad spend | ≥ break-even ROAS × 1.3 |
| CPA / CAC | Ad spend ÷ new customers | ≤ break-even CPA |
| Conversion rate (CVR) | Orders ÷ sessions | 1.5–3% |
| Add-to-cart rate | Sessions with ATC ÷ sessions | 6–10% |
| AOV | Revenue ÷ orders | Grow via bundles |
| Refund/return rate | Refunded orders ÷ orders | Sleep < 5%, apparel < 15% |
| Repeat rate (90-day) | Customers with 2+ orders ÷ customers | > 15% |
| Email list growth | New subscribers/week | Up and to the right |
| Affiliate revenue | Network-reported commissions | Tracked weekly |
| Chatbot | Chats, chat CVR, cost/chat | See `04-ai-chatbot` |
*Targets are starting assumptions; replace with our own numbers after 4 weeks.

## 3. Dashboard tiers (cost-aware)
| Phase | Tool | Cost | Why |
|---|---|---|---|
| Validation | Shopify Analytics + a Claude-built weekly report (artifact/HTML) from Shopify + ad exports | ~$0 | Enough at low volume |
| Paid tests | **Looker Studio** (free) fed by GA4 + Shopify + ads connectors, or a Claude-built dashboard pulling Shopify Admin API + Meta/TikTok APIs | $0–50/mo connectors | Combined view of spend + sales |
| Scaling (> ~$20–30k/mo revenue) | Polar Analytics (from ~$300/mo reported) or Triple Whale (quote-based / ~$219 reported) | $200–750/mo | Attribution, cohorts, multi-store |

## 4. Rhythm
- **Daily (2 min):** spend, orders, CPA, MER, anything red. Claude digest can do this.
- **Weekly (30 min):** run `.claude/skills/weekly-review` → wins/losses → LEARNINGS → next week's 3 priorities.
- **Monthly:** unit economics re-check per product; gate decisions; tool subscription audit.

## 4b. Own the data from day 1 (D-014: the future data/API business)
The platform can change; the dataset is the asset. Build it so it could one day be sold as an API.
| Layer | What | When |
|---|---|---|
| Capture | Shopify webhooks (orders, products, refunds) + GA4/Meta/TikTok exports + chatbot transcripts + every EXP-### result | Week 2+ (n8n) |
| Store | Our own Postgres (e.g. Supabase free tier) with a fixed schema: `stores`, `products`, `orders`, `ad_spend`, `experiments`, `learnings` | Week 2+ |
| Read | Dashboards read from our DB, not the platform, so a Shopify → Medusa move loses nothing | Phase 6 |
| Sell (later) | Aggregated, anonymised benchmarks only (e.g. "silk set CVR by angle", CPA ranges by category). **Never personal data**: UK GDPR, our own privacy policy, and platform terms (Shopify/Meta data cannot be resold raw) | After ~6 months of multi-store data + legal review |
Rule: every experiment and learning is stored as structured rows too, not only markdown. That ledger is the product.

## 5. Proven playbook (append wins here)
| Learning ID | Rule | Evidence |
|---|---|---|
| — | — | — |
