# 10 — Legal, Compliance & Operations (UK)

> Load when: setting up the company, writing policies, approving claims/ads, any "are we allowed to…" question.
> Market: **United Kingdom** (GBP). This is a checklist, not legal advice: confirm tax points with an accountant.
> Last reviewed: 2026-12-02. Sources in §5.

## 1. Company & tax setup checklist
| Item | Detail (checked 2026-12-02) | Status |
|---|---|---|
| Private limited company (Ltd) | Companies House online, **£100** (from 1 Feb 2026). SIC 47910. One Ltd can run several stores under trading names | ☐ |
| Director ID verification | Via GOV.UK One Login; required for new directors | ☐ |
| Business bank account | Tide / Starling / Monzo Business etc. Use it for all store income and costs | ☐ |
| Corporation Tax | Register with HMRC (Companies House prompts; deadline 3 months from starting to trade) | ☐ |
| VAT | Mandatory registration threshold **£90,000** taxable turnover (unchanged for 2026/27). Voluntary registration lets you reclaim VAT on costs/import VAT but adds 20% to B2C prices → **decide with the accountant** | ☐ |
| Import VAT / duty | Stock from outside the UK: import VAT is due. Goods ≤ £135 currently have customs-duty relief, but it's being repealed (expected by Oct 2028 or earlier). Plan for duty on low-value imports | ☐ |
| ICO data protection fee | ~**£52/yr** (tier 1, micro business). Use the ICO self-assessment | ☐ |
| Bookkeeping | Xero/QuickBooks/FreeAgent connected to Shopify + bank | ☐ |
| Accountant | 30-min call: VAT strategy, director pay, expenses | ☐ |
| Insurance | Public & product liability (bedding/textiles) | ☐ |
| Trademark | UK IPO search before choosing a brand; register (~£170+ for one class) once validated | ☐ |

## 2. UK consumer & advertising rules (apply to every page, ad, email and chatbot answer)
| Topic | Rule |
|---|---|
| **Fake reviews (DMCC Act 2024, in force 6 Apr 2025)** | Banned outright: fake, bought or AI-written reviews, and hiding incentivised reviews. Traders must take reasonable steps to stop fake reviews on their site. CMA can fine directly (up to 10% of global turnover) and opened review investigations in 2026 |
| **Drip pricing (DMCC)** | Show the total price, including unavoidable fees, as soon as a price is shown. Shipping cost visible before checkout |
| **Cancellation (Consumer Contracts Regs 2013)** | 14-day cancellation right after delivery + 14 days to refund. Must be stated in policies and order confirmation |
| **Ads (ASA / CAP Code)** | Ads must be legal, decent, honest, truthful. **No health claims** (sleep: never "cures insomnia/snoring/apnoea"). Objective claims need evidence on file. Influencer/affiliate content must be labelled **#ad** |
| **AI-generated people** | Platform AI labels on (TikTok, Meta). AI person must not pose as a real customer (that's a fake testimonial under DMCC) |
| **Pricing claims** | "Was £X" must be a genuine recent price (CTSI pricing guidance). No fake countdown timers/false scarcity (pressure selling = DMCC risk) |
| **Email/SMS (UK GDPR + PECR)** | Opt-in consent for marketing; "soft opt-in" only for existing customers with an unsubscribe in every message. Cookie banner with real consent before non-essential cookies |
| **Product safety** | General Product Safety Regulations 2005: only sell safe products; keep supplier/traceability info. Selling into Northern Ireland pulls in EU GPSR |
| **Fire safety (pillows, cushions)** | Furniture & Furnishings (Fire)(Safety) Regs 1988 (amended Oct 2025) **cover pillows** → get test evidence from the supplier. Weighted blankets: unclear, so ask Trading Standards (Primary Authority) before stocking |
| **Textile labelling** | Accurate fibre composition (e.g. "100% mulberry silk") under the Textile Products (Labelling) Regulations |
| **Apparel IP** | No designer names in ads/SEO ("dupe"), no look-alike logos/trade dress, no counterfeits. Compete on materials & process |
| **Environmental claims** | CMA Green Claims Code: no vague "eco/sustainable" without proof |

## 2b. "Roll a 6, your order's free" promotion (D-015): rules
A purchase-linked prize promotion. It is **not a lottery only if nobody pays more than the normal price to take part**
(Gambling Act 2005, Sch. 2: buying goods at their normal price is not "paying to enter"). The CAP Code, section 8, also applies to every ad and page that mentions it.
Not legal advice: get one review (solicitor or Trading Standards Primary Authority) before launch. Sources to re-verify: legislation.gov.uk (Gambling Act 2005 Sch. 2), asa.org.uk (CAP Code s.8), checked 2026-12-04.

| Rule | How we meet it |
|---|---|
| No price uplift | Same prices with or without the promotion. Never raise prices to fund it. Log prices before launch as evidence |
| Honest odds | Always say "1 in 6 chance". Never just "free order". The roll is genuinely random |
| Fair, can't be gamed | Roll generated **server-side** (crypto random) once per paid order, stored on the order with a timestamp. The page only displays it. No re-rolls, no refresh exploit |
| Significant terms shown before purchase (CAP 8.17) | On product page + basket: who can enter (UK, 18+), one roll per order, what is won (refund of item price, not postage), when it's paid (within 3 working days to the original payment method), start/end date, promoter = Quiet Space Ltd, link to full T&Cs |
| Prize actually awarded | Automated refund via Stripe/PayPal API + email. Weekly check: wins ≈ 1/6 of orders, all paid |
| Returns/cancellation interplay | Statutory 14-day cancellation still applies. If a winner cancels, they get any money still held; no double refunds |
| Records | Keep roll log, wins, refunds for 2 years (disputes, CMA/ASA questions) |
| Accounting | Book refunds as a promotion cost. Budget ≈ 16.7% of item revenue |

## 2c. Wellness, health, fitness and longevity: claim rules (D-020)
Not legal advice. Sources to re-verify before each new store: asa.org.uk (CAP Code s.12 health products, s.13 weight control, s.15 food and supplements), food.gov.uk (food business registration), gov.uk/MHRA (medical devices), gov.uk (GB nutrition and health claims register). Noted 2026-12-05.
| Topic | Rule for us |
|---|---|
| Health/medical claims | Don't say or imply a product prevents, treats or cures anything, or improves sleep quality, recovery, longevity or ageing, unless the claim is legally authorised and we hold the evidence. Describe the product (material, spec, use), not the outcome |
| Food and drink (Ritual store) | Register as a food business with the local council at least 28 days before trading; correct labelling and allergens; supplier lab/contaminant tests on file; only nutrition/health claims on the GB register (none planned) |
| Supplements | Not sold at launch (any store) |
| Medical devices | If a product's purpose is medical (diagnose, treat, monitor a condition), it's a medical device (MHRA): we don't sell these; affiliate links only, without our own medical claims |
| Electricals (recovery gadgets, lights) | UKCA marking, safety docs, warranty. Affiliate first |
| Fitness products | General product safety; clear size/use guidance; no body-transformation or weight-loss promises (CAP s.13) |
| Influencers/experts | #ad for anything paid or gifted; "expert" claims only for real, named, qualified people with permission |
| Data | Health-related data is special category under UK GDPR: **don't collect it** (no "tell us your sleep problems" forms storing health info) without a lawful basis and a DPIA |

## 3. Operations SOPs (create as needed)
Customer service macros (Claude-drafted) · returns process (14-day) · supplier reorder · monthly VAT-threshold watch (rolling 12-month turnover vs £90k) · weekly finance check.

## 4. Proven playbook (append learnings, e.g. ad rejections and how we fixed them)
| Learning ID | Rule | Evidence |
|---|---|---|
| — | — | — |

## 5. Sources (checked 2026-12-02)
gov.uk/government/news/companies-house-fees-are-changing-from-1-february-2026 · shippypro.com UK VAT 2026 guide ·
gov.uk reforming customs rules for low value imports; KPMG Aug 2026 LVI repeal note · ico.org.uk data protection fee ·
gov.uk furniture & furnishings fire safety regulations guidance; Bromley Trading Standards leaflet (pillows in scope) ·
competitionandmarkets.blog.gov.uk/2026/04/17/direct-consumer-enforcement-one-year-on; which.co.uk on the DMCC fake reviews ban.
