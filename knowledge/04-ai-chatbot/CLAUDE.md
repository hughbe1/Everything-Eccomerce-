# 04 — AI Shopping Assistant (Claude on every store)

> Load when: planning, building, tuning or costing the on-site chat assistant.
> Last reviewed: 2026-12-02 · Model prices from Anthropic model table cached 2026-11-03.

## 1. Key fact: the website bot is NOT covered by a Claude.ai subscription
A Claude Pro/Max subscription covers *you* using Claude (chat + Claude Code). A bot that answers *customers*
runs on the **Claude API** (console.anthropic.com), billed per token, pay-as-you-go. Budget it separately.

## 2. What the assistant does (scope v1 → v2)
| v1 (launch) | v2 (after data) |
|---|---|
| Answer product questions from catalogue + FAQ + policies | Personalised recommendations ("sleep quiz" in chat) |
| Shipping/returns/order-status questions | Add to cart from chat |
| Collect email when it can't answer → human follow-up | Bundles/upsell suggestions; multi-language |
| Log every question (→ FAQ gaps, product ideas, objections for ads) | Weekly Claude analysis of chat logs → content + page fixes |

## 3. Architecture options (decide at roadmap task P5-01)
| Option | How | Pros | Cons |
|---|---|---|---|
| **A. Shopify Storefront MCP + Claude API** | Small backend (e.g. serverless function) calls Claude with the store's `/api/mcp` tools for catalogue/cart/policies; chat widget in theme | Live catalogue + cart, one pattern for every store | Needs a small build; Storefront MCP availability must be verified |
| **B. Claude API + our own product data** | Backend feeds product JSON + FAQ (prompt-cached) to Claude | Works regardless of MCP access; simple | Must re-sync catalogue on changes |
| **C. Off-the-shelf AI chat app** | Install a Shopify chat app | Fastest | Less control, monthly fee, may not use Claude |
Recommendation: **B for v1** (simplest, reliable), move to **A** once Storefront MCP is confirmed for our stores.

## 4. Model choice & cost (per Anthropic pricing, cached 2026-11-03)
| Model | ID | Input / Output per 1M tokens | Est. cost per chat* | 1,000 chats/mo |
|---|---|---|---|---|
| Claude Haiku 5.5 | `claude-haiku-5-5` | $0.10 / $0.50 | ~$0.003 | ~$3 |
| Claude Sonnet 5.5 | `claude-sonnet-5-5` | $2 / $10 | ~$0.065 | ~$65 |
| Claude Opus 5.5 | `claude-opus-5-5` | $4 / $20 | ~$0.13 | ~$130 |
*Assumes ~25k input + 1.5k output tokens per conversation (4 turns, catalogue in prompt). Prompt caching cuts input cost further.
Plan: A/B test Haiku vs Sonnet on answer quality and conversion (see `07-experimentation`); default to the cheapest that holds quality.

## 5. Guardrails (write into the system prompt)
- Only answer from provided catalogue/policies; say "I'm not sure — can I get someone to email you?" otherwise.
- **No medical claims** (sleep store): never say a product treats insomnia, apnoea, anxiety, etc. Suggest a doctor for medical issues.
- Disclose it's an AI assistant. Never invent discounts, stock levels or delivery dates.
- Don't collect payment details in chat. Follow privacy policy for stored chat logs.

## 6. Metrics to track (feed `08-analytics-dashboards`)
Chats/day · % sessions that open chat · conversion rate of chatters vs non-chatters · unanswered-question rate ·
top 10 questions/week · cost per chat · revenue influenced.

## 7. Proven playbook (append wins here)
| Learning ID | Rule | Evidence |
|---|---|---|
| — | — | — |
