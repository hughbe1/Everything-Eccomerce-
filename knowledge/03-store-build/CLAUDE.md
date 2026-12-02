# 03 — Store Build (Shopify) & Store Cloning

> Load when: building, editing or launching a store; creating a new store from the template.
> Last reviewed: 2026-12-02

## 1. Platform decision: Shopify (one Shopify store per brand)
Why: best app ecosystem, built-in checkout (Shop Pay converts well), native Meta/TikTok/Google channels, and
Shopify's **AI Toolkit / Dev MCP** lets Claude read and write products, orders, inventory and themes directly
(open-sourced April 2026; install in Claude Code: `/plugin marketplace add Shopify/shopify-ai-toolkit`).
Storefront MCP (customer-facing, endpoint `/api/mcp`) powers the AI shopping assistant — availability to all merchants
was unclear in late 2026: **verify on shopify.dev before relying on it** (see `04-ai-chatbot`).

Plans (reported 2026, US; verify): Basic ~$39/mo monthly or ~$29/mo annual; Grow ~$105/$79; Advanced ~$399/$299.
Third-party payment gateway fees 2% (Basic) if not using Shopify Payments → **use Shopify Payments**.
Start every store on **Basic**. Upgrade only when the fee savings beat the plan difference.

## 2. Minimum viable premium store (launch checklist)
- [ ] Domain bought, connected, SSL on, branded email (e.g. hello@brand.com)
- [ ] Clean, fast theme (Shopify free "Dawn"/"Horizon"-family themes are fine to start — speed > fancy)
- [ ] Logo + 2 brand colours + 1–2 fonts (brand kit file in `stores/<store>/brand.md`)
- [ ] Homepage: hero promise, 3 benefits, bestsellers, social proof (real only), guarantee, FAQ
- [ ] Product page template: benefit-led title, 5–8 images incl. video, "why it's better" comparison, size/spec table, delivery estimate, reviews, FAQ, sticky add-to-cart
- [ ] Policies: shipping, returns (30-night trial is a strong sleep-store differentiator — cost it first), privacy, terms, contact
- [ ] Email capture pop-up (waitlist / 10% off / sleep guide lead magnet)
- [ ] Pixels/integrations: Meta (with Conversions API), TikTok (with Events API), Google & YouTube channel, GA4
- [ ] Reviews app (e.g. Judge.me free tier) — reviews only from verified buyers
- [ ] AI chat assistant (Phase 2 — see `04-ai-chatbot`)
- [ ] Test order placed end-to-end (pay, fulfil, refund)
- [ ] Mobile check on a real phone (80%+ of social traffic is mobile)
- [ ] Page speed check (aim LCP < 2.5 s on mobile)

## 3. Store-cloning playbook (automation target)
1. Copy `stores/_template/` → `stores/<new>/`, fill the brief.
2. New Shopify store → same app stack (keep a list in `stores/<store>/apps.md`).
3. Claude (via Shopify AI Toolkit) bulk-creates collections, products, metafields and pages from `products.md`.
4. Duplicate theme from the best-performing store, swap brand kit.
5. Run the launch checklist above. Target: new store live in ≤ 2 days of work once the playbook is proven.

## 4. Apps — keep it lean (every app slows the site and costs money)
| Need | Default | When |
|---|---|---|
| Reviews | Judge.me (free tier) | Launch |
| Email/SMS | Klaviyo (or Shopify Email to start) | Launch |
| Dropship | CJ / Spocket (per product) | Launch |
| A/B testing | Shoplift (theme tests) / Intelligems (price/offer tests), ~$99+/mo | Only at ≥ ~1,000 sessions/day (see `07-experimentation`) |
| Bundles/upsells | Shopify native bundles first | Phase 2 |

## 5. Proven playbook (append wins here)
| Learning ID | Rule | Evidence |
|---|---|---|
| — | — | — |
