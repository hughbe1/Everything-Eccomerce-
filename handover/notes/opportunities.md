# Handover notes: A12 opportunity scout (2026-12-07)

> Output: `research/opportunities/` (README, longlist, scores, bundles). Branch `agent/opportunities`, draft PR to `claude/affectionate-sagan-4fbj8v`.
> Research and markdown only. Nothing in `decisions/`, `learnings/`, `ROADMAP.md`, `FOUNDATION.md` or `T3-HANDOVER/` was edited: proposed rows are in §4–5 for the coordinator to log.

## 1. What I did
- Read the repo rules, T3-HANDOVER 00/02, DECISIONS (D-007, D-020, D-021, D-028, D-029), LEARNINGS, knowledge/01, 02, 10, 11, `research/store-ideas/` and A8's `research/inspiration/` (origin/agent/research).
- Web research 2026-12-06/07: UK and US TikTok Shop charts (Z.media weekly UK posts, FastMoss UK H1/Europe April/US Q3/US BFCM, Darkroom, SociaVault, FindNiche), brand/estimator pages, wholesale listings (Alibaba, Faire, Made-in-China, Global Sources, sock makers).
- Built a cost model matching A8's (FX 0.79, duty 12% worst case, import VAT 20%), low/mid/high supplier costs, break-even ROAS, TikTok Shop contribution.

## 2. Sources and how far to trust them
| Source type | Used for | Trust |
|---|---|---|
| Z.media weekly UK TikTok Shop charts (w/e 30 Aug, 20 Sep, 4 Oct, 11 Oct 2026) | What tops UK TikTok Shop; bundle formats | Third-party estimates (chart). No Nov–Dec UK posts exist |
| FastMoss blog reports (UK Jan–May 2026; Europe Apr 2026; US Q3; US BFCM 27–30 Nov 2026) | Same | Chart estimates; US figures are a signal only |
| Copyfy, ASINsight, SmartScout, Particl, accio | Brand revenue (Woobles, Bala, Emi Jay, charms) | Modelled; often disagree 3–10×; never quote as fact |
| beautymatter, sheknows, marieclaire, whowhatwear, smartertravel | Brand growth, trend status | Industry estimate / editorial |
| Alibaba, Faire, Made-in-China, Global Sources, Sockclub, DeadSoxy | Unit costs and MOQs | Listings, not quotes; Faire prices are reseller wholesale, not factory |
| explodingtopics | Search growth | Search tool; country/period often unstated |
Full URL list: `research/opportunities/longlist.md` §4.

## 3. Gaps and owner browser checks (each ≤ 45 min)
| # | Check | Why | Time |
|---|---|---|---|
| 1 | **Meta Ad Library (UK, active):** "exfoliating mitt", "grip socks", "heatless curler", "charm bracelet", "Swedish dishcloth". Note advertisers with ads live 30+ days and their offer (bundle? tiers?) | Ad longevity is unverified for every idea (L-007). D-008 needs it | 40 min |
| 2 | **TikTok app, Shop tab (UK):** search the same 5 terms; screenshot the top 5 listings' sold counts, prices and bundle formats | UK sold counts couldn't be read from this session | 30 min |
| 3 | **D-029 test** for the 10 named models (Kitsch, SILKE, No.1 Illume, NERRĀ, Lily Charmed, TALA, Grip & Flow, Who Gives A Crap, P.Louise as format only, Ridiculously Rich as format only): Trustpilot/on-site rating and count, phone checkout speed | None scored yet | 45 min |
| 4 | **Amazon UK** best-seller pages for "exfoliating gloves", "pilates socks", "Swedish dishcloths": price of the top 3 and their 1–3★ complaints | Cheapest anchor sets our perceived-value ceiling; complaints = our product brief | 30 min |
| 5 | **Supplier quotes** (Alibaba RFQ): viscose exfoliating mitt, silicone scalp brush, back strap, at 100/300/500 + sample cost + UK-delivery lead time; ask if any hold UK/EU stock | Shower kit costs are the least verified; TikTok Shop needs UK stock | 45 min |
| 6 | Royal Mail Click & Drop: current large-letter and small-parcel prices for a 100 g and 300 g item | Postage £1.80/£3.20 are assumptions | 15 min |
| 7 | UK Trade Tariff codes and duty for: viscose mitt, cotton socks, stainless steel imitation jewellery, cellulose cloths | Duty 12% is a worst-case placeholder | 30 min |

Other gaps: no Nov–Dec 2026 UK chart data; Amazon Movers & Shakers not readable; no factory price found for charms or dishcloths; "Most chosen" label (D-027) issue applies to any bundle "Best seller" badge too.

## 4. Proposed decisions (for `decisions/DECISIONS.md`, next free IDs; status Proposed)
| ID | Date | Decision | Why | Alternatives | Revisit when | Status |
|---|---|---|---|---|---|---|
| D-0xx | 2026-12-07 | **Bundle playbook for every store:** 3 tiers (starter · most complete · gift), savings shown only against genuine current single prices, top tier ≥ £35 (free delivery, D-022), collectible drops with real end dates; no "worth £X", "was" prices, timers or fake scarcity | Owner wants packaged perceived value; UK's top TikTok Shop formats are trios/routine sets/starter sets (Z.media, FastMoss 2026); DMCC limits how value can be shown | Single SKUs only; discount-led offers | After 100 orders per store: AOV and attach rate | Proposed |
| D-0xx | 2026-12-07 | **Silk hair range inside Sleep launches with tiers:** scrunchie trio £21 · Overnight Hair Set £39 · Gift Set £45 (+ curler £25 single) | Fastest, cheapest addition (same supplier); 67–69% gross margin at mid cost | A8's £49 set; hair as a separate store | Silk scrunchie quote > $1.80 (margin < 65%) | Proposed |
| D-0xx | 2026-12-07 | **Ritual pillar opens with a non-food product: the Exfoliating Shower Kit** (£12 pair · £28 kit · £42 gift · £14 refill); matcha follows once food compliance is costed. Amends D-021 | No food registration or lab tests; 79–83% gross margin; refill cycle | Matcha first (D-021); no Ritual store until food costed | Owner checks 1–2 show no UK advertiser/seller traction; quotes push margin < 70% | Proposed |
| D-0xx | 2026-12-07 | Park charm bracelets and dishcloth refills (off-niche, D-020); charms are the first non-wellness option if the portfolio ever widens | Keep focus; charms have test/trend risk | Open a non-wellness store now | Sleep and Studio both pass G1 | Proposed |

## 5. Proposed learnings (for `learnings/LEARNINGS.md`, next free IDs)
| ID | Date | Tags | Outcome | Learning | Evidence | Applies when |
|---|---|---|---|---|---|---|
| L-0xx | 2026-12-07 | `store:all` `stage:product` | 🟨 Directional | UK TikTok Shop's top sellers in 2026 are bundles: a £16–20 lip "Treat Trio" ranked #1 by GMV in 3 of 4 weeks read (Aug–Oct), and numbered routine sets earned £1.3–1.9M each in H1 → package our allowed categories as trios/routine/starter sets | Z.media UK weekly charts; FastMoss UK H1 2026 (chart estimates) | TikTok Shop UK; impulse price £15–45 |
| L-0xx | 2026-12-07 | `store:all` `stage:paid-ads` | ⚠️ Gotcha | Even at 70–83% gross margin, £12–45 bundles break even at ROAS 1.5–2.2 (before dice) vs typical DTC first-purchase ROAS 1.0–1.5 → impulse bundles need organic/TikTok Shop and refills, not first-order paid ads | `research/opportunities/bundles.md` cost model; A8 benchmarks | Any sub-£45 product on paid social |
| L-0xx | 2026-12-07 | `store:all` `stage:legal` | ⚠️ Gotcha | "Perceived value" must come from real things (genuine single prices, real top tier, gift packaging, real collection end dates); "worth £X", "was" prices and timers are DMCC risks | `knowledge/10-legal-ops` §2; `bundles.md` §7 | Every bundle page and ad |

## 6. For the coordinator
- Merge only after a quick read of `README.md`. No code touched.
- A8's `research/inspiration/` lives on `origin/agent/research` (not yet merged at time of writing); this work references it by path.
- If D-0xx (Ritual = shower kit) is accepted, `T3-HANDOVER/02-WELLNESS-PORTFOLIO.md` §2 line 3 needs updating by whoever owns that file.
