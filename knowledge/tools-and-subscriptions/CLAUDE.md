# Tools & Subscriptions — What to Buy, When, and Why

> Load when: buying/cancelling any tool, or asked "what subscription do I need?".
> Researched 2026-12-02. Prices are mostly third-party reports (US) and change often → **verify on the vendor's
> pricing page before paying**. Rule: buy a tool only when the roadmap task that needs it is next.

## 1. Claude — which plan (the question you asked)
| Plan | Price | What it covers | Verdict |
|---|---|---|---|
| Free | $0 | Chat only, **no Claude Code** | ❌ Not enough |
| **Pro** | $20/mo (~$17/mo annual) | Claude chat + Claude Code, shared usage limits (5-hour window + weekly cap) | ✅ **Now (planning & light work)** |
| **Max 5x** | $100/mo | 5× Pro usage, same tools | ✅ **Upgrade when building starts** (store builds, daily content + reporting runs) — or as soon as you hit Pro limits twice in a week |
| Max 20x | $200/mo | 20× Pro usage | ⏸ Only if Max 5x limits block you regularly (multiple stores running daily automations) |
| **Claude API** (console.anthropic.com) | Pay per token, no subscription | Powers the **website chatbot** and unattended automations (n8n, scripts). NOT included in Pro/Max | ✅ From the chatbot phase. Budget $10–50/mo at launch (see `04-ai-chatbot`) |

**Most cost-effective path:** Pro now → Max 5x when Phase 2 (store build) starts → API credits added for chatbot/automations.
Sources: [Anthropic help: Claude Code with Pro/Max](https://support.claude.com/en/articles/11049741), third-party plan comparisons (dev.to, superblocks.com) — limits change often; check claude.com/pricing.

## 2. Full stack by phase (≈ monthly cost)
> Most vendors bill UK customers in GBP or USD; USD figures below are vendor list prices. One-off UK setup costs:
> Companies House £100, ICO fee ~£52/yr, domain ~£10–15/yr, optional UK IPO trademark ~£170+ per class.
> SEO tools: owner may already have Semrush/Ahrefs; if not, start with free GSC + free tiers, buy only once SEO is a weekly task.
### Phase 0–1: Foundation & Research (~$20–60/mo)
| Tool | Purpose | Cost |
|---|---|---|
| Claude Pro | Planning, research, writing | $20 |
| Google Workspace or free Gmail + domain email via host | Business email | $0–7 |
| Domain(s) | Store URLs | ~$15/yr each |
| Canva (free) / CapCut (free) | Quick visuals & edits | $0 |
| Free research: TikTok Creative Center, Meta Ad Library, Google Trends | Product research | $0 |

### Phase 2–3: Build & Organic Validation (~$150–300/mo)
| Tool | Purpose | Cost |
|---|---|---|
| Claude Max 5x | Heavy building, content, analysis | $100 |
| Shopify Basic (per store) — **UK** | Store | **~£25/mo monthly or ~£19/mo annual**; Shopify Payments UK online cards ~2% + 25p on Basic (third-party gateway adds 2%) — verify at shopify.com/uk/pricing |
| Klaviyo free / Shopify Email | Email | $0 to start |
| Judge.me | Reviews | Free tier |
| ONE AI video tool: Creatify (~$39) **or** HeyGen (~$29+) | UGC-style + avatar videos | $30–40 |
| ONE AI fashion-model tool (apparel only, later): FASHN (~$9+) or Photoroom | On-model images | $10–35 |
| Dropship apps (CJ / Spocket) | Product supply | $0–40 |

### Phase 4–5: Paid Tests & Automation (~$250–450/mo + ad spend + API)
| Tool | Purpose | Cost |
|---|---|---|
| Claude API credits | Chatbot + automations | $10–50 |
| n8n Cloud Starter (~€24/mo, per-execution billing; self-host free) **or** Make Core (~$10.59/mo, per-operation) | Glue between Shopify, Claude API, ads, Drive, Sheets | $10–25 |
| Looker Studio | Dashboards | Free |
| Arcads (~$110/mo for ~10 videos) — only once an angle is proven | Most realistic UGC actors | $110 |

### Phase 6: Scaling (only when revenue justifies)
| Tool | Purpose | Cost | Trigger |
|---|---|---|---|
| Shoplift or Intelligems | Site/price A/B tests | ~$99+/mo | ≥ 1,000 sessions/day |
| Polar Analytics / Triple Whale | Attribution & multi-store BI | ~$219–750/mo | > ~$20–30k/mo revenue |
| 3PL | Fulfilment | Per order | > 10–15 orders/day |

## 3. Recommendation: n8n vs Make
n8n bills per *workflow run* (a 20-step flow costs the same as a 2-step one) and can be self-hosted free → better
for multi-step ecommerce + AI flows. Make is cheaper/simpler for a handful of small automations.
**Default: n8n Cloud Starter**, revisit self-hosting once workflows are stable.

## 4. Subscription audit rule
Monthly (in the weekly-review skill, first week of month): list every paid tool, last time it was used,
and whether it's tied to an active roadmap task. Unused for 30 days → cancel. Log in `decisions/DECISIONS.md`.

## 5. Sources (checked 2026-12-02)
Shopify pricing: shopify.com/pricing, nerdwallet.com/article/small-business/shopify-pricing ·
AI UGC tools: creatify.ai/blog/the-8-best-ai-ugc-ad-tools-in-2026, heygen.com/blog/best-ai-avatar-tools-ugc-ads ·
A/B apps: apps.shopify.com/intelligems, apps.shopify.com/shoplift · Analytics: g2.com Polar vs Triple Whale, podvector.ai comparison ·
Automation: zapier.com/blog/n8n-vs-make, costbench.com/compare/make-vs-n8n · Fashion AI: photoroom.com/blog/ai-fashion-model-generators.
