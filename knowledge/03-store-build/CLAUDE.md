# 03 — Store Build (Medusa v2) & Store Cloning

> Load when: building, editing or launching a store; creating a new store from the template.
> Last reviewed: 2026-12-04. Platform: **Medusa v2** (D-014, replaces Shopify D-001).

## 1. Platform decision: Medusa v2, one codebase, one sales channel per brand
Why: open source (MIT), TypeScript, headless. We own the database, so every order, test and learning lands in our own Postgres,
which is the base of the future data/API business. Claude writes and maintains the code from this repo.

**Facts (npm, checked 2026-12-04):**
- `@medusajs/medusa` is at **2.23.2** and needs **Node ≥ 22.22**.
- Stripe is an **official** module (`@medusajs/payment-stripe`).
- PayPal has **community plugins only**. Pick one with recent releases and read its code before using it.

**Multi-store:** one Medusa backend can serve several brands through **sales channels** plus separate storefronts, so Apparel later doesn't need a second backend.

**What Shopify gave us for free that we now build or replace** (each is a build task in `FOUNDATION.md`):
| Shopify had | Our replacement |
|---|---|
| Hosted checkout, Shop Pay | Next.js starter storefront checkout + Stripe (Apple/Google Pay, Klarna) + PayPal |
| Theme editor | Our own Next.js storefront styled to `stores/<store>/brand.md` (prototype: `mockups/sleep-store/`) |
| Meta/TikTok/Google channels | Pixels + server-side events (Meta CAPI, TikTok Events API) + a product feed endpoint for Google Merchant Center |
| Dropship apps (CJ, Spocket) | Supplier APIs, or manual/CSV fulfilment at launch; automate when volume justifies it |
| Judge.me reviews | A review platform with an API (e.g. Reviews.io / Trustpilot), verified buyers only |
| Klaviyo integration | Klaviyo via its API (events: viewed, added to cart, ordered) |
| Transactional emails | Resend or SendGrid via a Medusa notification module |
| Built-in analytics | Our Postgres + Metabase/Looker Studio (`08-analytics-dashboards`) |

## 1b. Tech stack (accepted 2026-12-04, D-014 + D-016). Principle: **own the brain and the data, rent cheap hosting**
| Layer | Choice | Notes |
|---|---|---|
| Commerce backend | Medusa v2 server + worker on Railway (or Render) | Products, carts, orders, inventory, promotions, tax regions |
| Database | Postgres on Supabase | Single source of truth; daily backups on; analytics tables live alongside |
| Cache / events | Redis (Railway or Upstash) | Required for production Medusa modules |
| Storefront | Next.js (Medusa starter) on Vercel | Styled to brand.md; fast pages for SEO |
| Files / images | Supabase Storage or Cloudflare R2 | S3-compatible file module |
| Payments | Stripe (official) + PayPal (community plugin) | Stripe also runs the dice-roll refunds (D-015) |
| Promotion engine | Custom Medusa module: server-side dice roll on `order.placed`, refund through the payment provider | Rules: `10-legal-ops` §2b |
| Admin | Medusa Admin (built in) | Owner manages orders, refunds and stock |
| Claude ↔ store | Claude Code edits the repo + Medusa Admin API scripts | Product data, copy and prices live in this repo and are pushed by script |
| AI shopping assistant | Claude API (Haiku 5.5 default) through a Next.js API route that reads our catalogue | See `04-ai-chatbot` |
| Email/SMS | Klaviyo (free tier) via API | Flows in `09-retention` |
| Automation glue | n8n Cloud | Daily digest, alerts |
| Creative | Creatify or HeyGen + CapCut + own phone footage | `05-creative-content` |

**Monthly cost target:** ≤ £40 at launch, using free tiers where possible. Verify each vendor's price before signing up and record it here with the date.

## 2. Minimum viable premium store (launch checklist)
- [ ] Domain bought, connected, SSL on, branded email (e.g. hello@brand.com)
- [ ] Fast storefront (Next.js starter styled to brand.md; speed > fancy)
- [ ] Logo + 2 brand colours + 1–2 fonts (brand kit file in `stores/<store>/brand.md`)
- [ ] Homepage: hero promise, 3 benefits, bestsellers, social proof (real only), guarantee, FAQ
- [ ] Product page template: benefit-led title, 5–8 images incl. video, "why it's better" comparison, size/spec table, delivery estimate, reviews, FAQ, sticky add-to-cart
- [ ] Policies: shipping, returns (14 days, D-018), privacy, terms, contact
- [ ] Email capture pop-up (waitlist / 10% off / sleep guide lead magnet)
- [ ] Pixels/integrations: Meta (with Conversions API), TikTok (with Events API), Google & YouTube channel, GA4
- [ ] Reviews app (e.g. Judge.me free tier) — reviews only from verified buyers
- [ ] AI chat assistant (Phase 2 — see `04-ai-chatbot`)
- [ ] Test order placed end-to-end (pay, fulfil, refund)
- [ ] Mobile check on a real phone (80%+ of social traffic is mobile)
- [ ] Page speed check (aim LCP < 2.5 s on mobile)

## 3. Store-cloning playbook (automation target)
1. Copy `stores/_template/` → `stores/<new>/`, fill the brief.
2. New sales channel + storefront on the same Medusa backend (keep integrations in `stores/<store>/apps.md`).
3. Claude (via Medusa Admin API scripts) bulk-creates collections, products, metafields and pages from `products.md`.
4. Reuse the storefront components from the best-performing store, swap the brand tokens.
5. Run the launch checklist above. Target: new store live in ≤ 2 days of work once the playbook is proven.

## 4. Integrations — keep it lean (each one is code to maintain)
| Need | Default | When |
|---|---|---|
| Reviews | Reviews.io or Trustpilot via API (Judge.me is Shopify-only) | Launch |
| Email/SMS | Klaviyo via API | Launch |
| Dropship | CJ API, or manual/CSV orders at low volume | Launch |
| A/B testing | Our own split in the Next.js storefront (e.g. GrowthBook free tier) | Only at ≥ ~1,000 sessions/day (see `07-experimentation`) |
| Bundles/upsells | Medusa bundled products / promotions first | Phase 2 |

## 5. Proven playbook (append wins here)
| Learning ID | Rule | Evidence |
|---|---|---|
| — | — | — |
