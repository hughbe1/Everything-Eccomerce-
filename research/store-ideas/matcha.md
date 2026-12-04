# Idea #3: Matcha ritual & subscription (score 102/130)

> Researched 2026-12-04. Rubric 78/100 + extras 24/30 (see `LONGLIST.md`).
> **Why it matters:** the closest match to Reformed (functional coffee, subscription, design-led), which we already model for sleep.
> It is the best **data-business** idea on the list: monthly reorders, taste preferences, daily ritual timing.
> **Why it's not #1:** it is food. Food-business registration, labelling and contaminant testing add work, and the category is filling fast (Pukka, Grind, PerfectTed).

## 1. Evidence (checked 2026-12-04)
| Signal | Number | Source | Confidence |
|---|---|---|---|
| PerfectTed revenue | £8.2m (2024) → ~£29m (2025); forecast > £30m | foodnavigator.com (Aug 2026); febe.com Growth 100 2026 (snippet) | Med–high (list uses filed accounts) |
| PerfectTed share | 55% of UK grocery matcha | thegrocer.co.uk Jan 2025 (Circana, brand-cited) | Medium |
| Café demand | 1.6m matcha drinks sold by 2,106 UK sellers in Jun–Jul 2025; up every year since 2020 | squareup.com/gb "Britain's matcha moment" | Medium (card data) |
| New entrants | Pukka loose-powder + "ceremonial" matcha (Sep 2026); Grind DTC matcha collection; Shinzo stick packs | grocerygazette.co.uk; thegrocer.co.uk; foodnavigator.com | High |
| DTC subscription model | Kenko: ceremonial matcha sold mainly on own site with subscription | balancejournal.co review | High (listing), no revenue |
| Note | "Ceremonial" has **no regulated definition** | foodnavigator.com trade report | High |

## 2. Teardowns (template: `knowledge/11-competitor-research` §4)

### 2a. PerfectTed (UK)
| Field | Finding |
|---|---|
| Size | ~£29m 2025; Steven Bartlett-backed; fastest-growing founder-led business in FEBE 2025 |
| Products | Matcha powder tins, instant latte powders (Original, Vanilla), RTD cans, concentrates, Nespresso-compatible pods |
| Channels | Grocery-led (Tesco, Waitrose, Holland & Barrett from Apr 2026), Amazon, DTC |
| Launch cadence | New format every few months (pods → RTD → concentrate → latte powder) |
| Moat | Grocery distribution + investor-founder audience: **hard to model** |
| Model / do better | Model: format ladder and fast launches. Better: DTC-only premium grade with origin transparency (farm, harvest, lab test) |

### 2b. Kenko (DTC ceremonial matcha)
| Field | Finding |
|---|---|
| Products | Ceremonial organic Japanese matcha, starter kits (whisk, bowl), subscription |
| Offer stack | Subscribe-and-save on own site (browser check % and free-shipping threshold) |
| Page structure | Browser check (expect: grade comparison table, origin, how-to-prepare video) |
| Model / do better | Model: starter kit + refill subscription. Better: UK-first price, lab-test certificate per batch on the page |

### 2c. Grind (UK coffee DTC → matcha)
| Field | Finding |
|---|---|
| Move | Launched a DTC matcha collection to ride the trend (thegrocer.co.uk) |
| Lesson | A coffee-subscription brand with millions of customers added matcha: confirms demand, raises competition |

## 3. Product ladder (proposed)
| SKU | Price | Est. landed | Notes |
|---|---|---|---|
| Ceremonial-grade matcha 30 g | £24 | £6–9 | Lab-tested batch, origin stated |
| Starter ritual kit (30 g + bamboo whisk + bowl + scoop) | £49 | £14–18 | Hero, gift |
| Refill subscription 30 g/month | £20 | £6–9 | 15–20% below one-off, skip/cancel anytime |
| Latte-grade 100 g | £22 | £6–8 | Entry / daily drinkers |
Costs are unverified estimates: get 3 Japanese/UK importer quotes with lab reports (lead, pesticides).

## 4. Gap analysis
| Area | What the leaders have that drives revenue | What we have today | Gap | How we close it | Cost/time | Priority |
|---|---|---|---|---|---|---|
| Product / hero SKU | Recognisable tin + new formats | Nothing | Total | Starter ritual kit as hero | £150 samples, 3 h | **P1** |
| Price architecture | £15–£40 tins, kits, pods | — | — | Ladder in §3 | 1 h | P1 |
| Offer engine | Subscribe & save, starter kits | Dice roll | Small | Dice roll on first order; subscription discount is a real everyday price | 1 h | P2 |
| Subscription / repeat | Core of model | **Medusa has no built-in subscriptions** | Big | Build a subscription module (Medusa recipe) + Stripe Billing | 8–15 h (Claude builds) | **P1** |
| Social proof volume | Thousands of reviews, grocery presence | Zero | Total | Sampling at Pilates/yoga studios and cafés | £200, 4 h | P1 |
| Creative / UGC | Daily ritual videos, café-style pours | Zero | Total | 3 videos/week: whisk ASMR, "matcha vs coffee crash" (no health claims), recipe reels | 3 h/week | P1 |
| Paid media | PerfectTed/Grind scale | None | Large | After G1 only | £300 | P3 |
| SEO / content | Recipe + "best matcha UK" pages | Owner SEO skills | Advantage | Recipe hub + grade guide | 5 h | P2 |
| Email / SMS | Subscription lifecycle | None | Big | Welcome, first-refill nudge, win-back | 3 h | P2 |
| Retail / wholesale | Grocery, H&B | None | **Can't match** | Stay DTC + cafés/studios only | — | P3 |
| Brand / design | Strong packaging | Reformed-style system available | Small | Reuse system with a new signature colour | 4 h | P2 |
| Fulfilment | Fast | Same warehouse | Parity | Letterbox tins | — | — |
| Data / analytics | Retail data via panels | Own Postgres | Ahead | Consumption cadence per customer = benchmark dataset | 2 h | P2 |

## 5. Compliance (UK) — the main cost of this idea
- Register as a food business with the local council ≥ 28 days before trading (free, gov.uk). Food labelling (name, weight, origin, allergens statement, best-before, business address).
- Batch certificates of analysis: lead and pesticide residues (green tea can exceed limits). Organic claims need certification.
- **No health claims** unless on the GB nutrition and health claims register ("calm focus", "detox", "boosts metabolism" are out).
- Re-verify all of the above with Trading Standards / FSA before stock. Not legal advice.

## 6. 30-day "model it" plan (~5 h/week, only after sleep G1)
| Week | Tasks | Hours |
|---|---|---|
| 1 | Browser checks: Kenko and 2 other DTC matcha sites (offers, subscription %), Ad Library "matcha" UK · Request 3 supplier quotes + lab reports | 5 |
| 2 | Council food-business registration · Label draft · Sample tasting + film 6 videos | 5 |
| 3 | Waitlist page on a new storefront · Post 6 videos · Recipe SEO page | 5 |
| 4 | Studio/café sampling (5 venues) · Measure sign-ups · Decide G1 | 5 |

## 7. Validation gate
G1 + **≥ 30 people pre-commit to a subscription** (waitlist with "subscribe at launch" choice) before building the subscription module.
Margin rule: subscription contribution ≥ 45% after postage.
