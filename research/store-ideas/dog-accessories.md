# Idea #5: Premium dog accessories (score 97/130)

> Researched 2026-12-04. Rubric 74/100 + extras 23/30 (see `LONGLIST.md`).
> **Why it's on the list:** UK dog owners spend heavily and repeatedly, the data is very rich (breed, size, age, birthday), and the leader
> (Lords & Labradors) wins on email and retail, which we can model. **Why it's #5:** beds are bulky (shipping cost, storage), and the
> leader already sells in Dunelm, John Lewis and Next.

## 1. Evidence (checked 2026-12-04)
| Brand | Signal | Source | Confidence |
|---|---|---|---|
| Lords & Labradors (Edinburgh) | > £5m annual DTC revenue before agency work; CRM revenue +74% YoY; top 2% of Klaviyo accounts globally by attributed revenue; "record sales" | growth.shop case study; edinburghnews.scotsman.com | Medium (agency/brand-reported) |
| Lords & Labradors retail | Beds at Dunelm £110–£190, John Lewis £149.99–£189.99, Next £90–£150 (sale £43–£60) | dunelm.com, johnlewis.com, next.co.uk listings | High |
| Butternut Box | $161m revenue 2023; $84m debt round May 2025 | cbinsights.com | Medium–high (food, not our model) |
| Scrumbles | Weekly sales > £1m, DTC fastest-growing channel | thegrocer.co.uk (undated) | Medium |
| Charley Chau | No revenue found | — | Browser check |
Note: a modelled Lords & Labradors figure of ~$1.2m (prospeo.io) contradicts the agency number: ignore it.

## 2. Teardowns (template: `knowledge/11-competitor-research` §4)

### 2a. Lords & Labradors
| Field | Finding |
|---|---|
| Top products | Sleepy Burrow beds, high-wall and box beds (velvet, bouclé, herringbone), collars/leads, personalised items, coats (browser check best-seller order) |
| Prices | Beds £90–£190 by size; accessories browser check |
| Offer stack | Seasonal sales (visible on Next markdowns), gifting, Christmas collections. Browser check free-shipping threshold |
| Email | **The engine:** top-2% Klaviyo account, CRM +74% YoY (growth.shop) |
| SEO | Search marketing +36.2% revenue; BFCM Google Ads +29% month on month (click.co.uk case studies) |
| Retail | Dunelm, John Lewis, Next (and Tesco per agency copy, unconfirmed) |
| Model / do better | Model: email calendar, fabric-led seasonal drops, sizing by breed. Better: washable covers + replacement-cover reorder, size-by-breed tool, UK dispatch 48 h |

### 2b. Butternut Box (reference for data, not product)
| Field | Finding |
|---|---|
| Model | Fresh dog food subscription, dog profile at sign-up (breed, weight, age, activity) |
| Lesson | The dog profile **is** the data asset; every order is personalised. Our version: a free "dog profile" at checkout powering size advice and birthday emails |

### 2c. Charley Chau (UK, browser check)
Premium handmade dog beds; teardown needs a browser session (prices, offer, Ad Library).

## 3. Product ladder (proposed, light SKUs first to avoid bulky stock)
| SKU | Price | Est. landed | Notes |
|---|---|---|---|
| Leather or biothane collar + lead set | £45 | £8–12 | Light, giftable |
| Personalised ID tag | £15 | £2–3 | Engraving partner |
| Washable replacement bed cover | £39 | £8–10 | Repeat product |
| Calming-style donut bed (dropship UK warehouse) | £79–£129 | £25–40 | Dropship test only (bulky) |
| Birthday box (toy + bandana + tag) | £35 | £8–10 | Data-driven repeat |

## 4. Gap analysis
| Area | What the leaders have that drives revenue | What we have today | Gap | How we close it | Cost/time | Priority |
|---|---|---|---|---|---|---|
| Product / hero SKU | Signature bed in seasonal fabrics | Nothing | Total | Light hero (collar + lead set); beds dropship | £300, 4 h | P1 |
| Price architecture | £15 tags → £190 beds | — | — | Ladder in §3 | 1 h | P1 |
| Offer engine | Seasonal edits, gifting | Dice roll | Small | Birthday-box offer | 1 h | P2 |
| Subscription / repeat | Covers, birthdays, coats each winter | None | Medium | Dog profile + birthday + 12-month cover reminder | 3 h | P1 |
| Social proof | Feefo/Trustpilot volume, retailer reviews | Zero | Total | Seed 20 dog creators; real reviews only | £400, 5 h | P1 |
| Creative / UGC | Dog-in-bed lifestyle | Zero | Total | 3 videos/week (dogs film well) | 3 h/week | P1 |
| Paid media | Google Ads + Meta, mature | None | Large | After G1 | £300 | P3 |
| SEO / content | Strong search marketing | Owner SEO skills | Medium | "Best dog bed for [breed] UK" page set (programmatic, 50 breeds) | 6 h | P2 |
| Email / SMS | **Top-2% Klaviyo** | None | **Largest gap** | Profile-driven flows from day one | 4 h | P1 |
| Retail / wholesale | Dunelm, John Lewis, Next | None | Can't match early | Independent pet shops via Faire later | — | P3 |
| Brand / design | Heritage country look | None | Large | New brand, fabric photography | £300, 6 h | P2 |
| Fulfilment | Retail stock everywhere | Same warehouse; beds bulky | Medium | Beds dropship from UK warehouse only | 2 h | P2 |
| Data / analytics | Klaviyo-level | Own Postgres | **Ahead** | Dog profile table: breed, weight, birthday → benchmark data | 3 h | P2 |

## 5. Compliance (UK)
GPSR (safety, traceability). Pet toys are not covered by the Toy Safety Regulations but must still be safe (choking, dyes). Treats = animal feed rules (council registration): **leave out at first**. Check with Trading Standards whether pet beds fall under furniture fire-safety rules (likely not, unconfirmed). Low–medium overall.

## 6. 30-day "model it" plan (~5 h/week)
| Week | Tasks | Hours |
|---|---|---|
| 1 | Browser checks: Lords & Labradors best-sellers, email sign-up (log welcome flow), Ad Library · Supplier quotes (collars, tags) | 5 |
| 2 | Dog-profile field design in Medusa (customer metadata) · Waitlist storefront with "tell us about your dog" | 5 |
| 3 | Samples · 6 videos · Programmatic breed-page template (5 breeds first) | 6 |
| 4 | Post, measure, decide G1 | 4 |

## 7. Validation gate
G1 + ≥ 60% of waitlist sign-ups complete the dog profile (proves the data angle) + collar set contribution ≥ 50% of price.
