# Parity scorecard: us vs the top 5 + 2 UK benchmarks

> Agent A8, 2026-12-06. Compares 30 practices across Quince, Drowsy, Kitsch, Blissy, Slip, plus two UK DTC wellness benchmarks: **Panda London** (bedding, Reviews.io 4.8 / ~10k) and **SILKE London** (silk hair, in 177 Boots stores).
> Competitor evidence: `competitors.md` and the teardowns in `stores/sleep/competitors/`, checked 2026-12-05.
> "Us today" comes from the open PRs (read 2026-12-06):
> - #1–#3 storefront: product buy box with gift option, delivery estimate, the "Free UK delivery over £35 · 14-day returns" line, a single-form checkout with Stripe test mode, and the dice reveal.
> - #4 content (A7): spec-led product copy, policies, welcome emails 1–3, 2 SEO articles, marketplace listings.
> - #6 backend (A1): Medusa catalogue, Pair kit, £29 add-on promotion, £35 threshold, an inactive TikTok Shop channel, feed-ready SKUs.

**Key:**
- **Y** = does it (1 point), **P** = partly or only planned (0.5), **N** = no (0), **?** = not verified (left out of the maths).
- **Weight:** 3 = high revenue impact, 2 = medium, 1 = low.
- **Gap:** size of our gap: L (large), M (medium), S (small), 0 (none).
- **Effort:** S ≤ 45 min, M = one agent session, L = several sessions or needs real customers.
- **Owner:** A1 backend, A2 payments, A3 storefront, A4 waitlist, A5 data, A7 content, Auto (automation agent), Owner.

## 1. Scorecard
| ID | Practice | W | Quince | Drowsy | Kitsch | Blissy | Slip | Panda | SILKE | **Us today** | Gap | Effort | Owner |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Product** |||||||||||||
| P1 | Momme/grade stated on the product page | 2 | Y [E1] | ? (homepage says only "mulberry silk") [E2] | N (polyester satin) [E3] | P (22 momme in image alt text) [E4] | ? | ? | ? | Y (A7 product copy) | 0 | — | — |
| P2 | Certificate number shown | 1 | Y (OEKO-TEX number) [E1] | ? | N | ? | ? | ? | ? | P (placeholder until samples) | S | S | Owner → A7 |
| P3 | "Made in / ships from" stated openly | 2 | Y [E1] | ? | ? | ? | ? | ? | ? | P (planned per L-006; not yet in copy) | S | S | A7 |
| P4 | Price ladder: entry → hero → set → big gift | 3 | Y | Y [E2] | Y | Y [E4] | Y [E5] | Y [E6] | Y [E7] | Y (£15 → £24 → £39 → £59 → £69, A1 seed) | 0 | — | — |
| P5 | Silk hair range (curler, bonnet, scrunchies) | 2 | P (scrunchies in a set) | N | Y | Y (bonnets) [E4] | Y (scrunchies) [E5] | N | Y [E7] | P (scrunchies only) | M | M | Owner (samples) → A1 |
| P6 | Many colours / regular drops | 1 | Y (9 colours) [E1] | Y | Y | Y | Y | ? | ? | P (4 colours planned, D-023) | S | S | A1 |
| **Offer** |||||||||||||
| O1 | Free-delivery threshold ≤ £50, shown site-wide | 3 | Y (free GB delivery) [E1] | N ("too high", Trustpilot) | ? | ? | Y (£50) [E5] | Y (£30) [E6] | N (£55) [E7] | Y (£35, D-022) | 0 | — | — |
| O2 | Bundles / multibuys | 3 | Y (£50 set) | Y | Y | Y (buy 3 get 1) | Y | Y | Y (15% off 2+) | Y (Pair £69, £29 add-on) | 0 | — | — |
| O3 | Returns window or trial ≥ 30 days | 2 | Y (365 days) | Y (60 days) [E2] | ? | ? | ? | Y (30/100 nights) [E6] | ? | N (14 days, D-018) | M | S | Owner decision (EXP) |
| O4 | Buy now, pay later (Klarna/Afterpay) | 1 | N | ? | ? | ? | Y (Afterpay) | Y (Klarna) | Y (Klarna) | P (Stripe can add Klarna; not wired) | S | M | A2 |
| O5 | Gift options (box, card, hidden prices) | 2 | N | Y | Y (gift set) | ? | Y | ? | Y | Y (gift flag, handwritten card, hidden prices) | 0 | — | — |
| O6 | One memorable signature hook or offer | 2 | Y (price honesty) | N (sale-led) | Y (no-heat) | Y (buy 3 get 1) | ? | Y (trials) | ? | Y (dice roll, PR #3) | 0 | — | — |
| **Trust** |||||||||||||
| T1 | Hundreds+ of reviews on the product page | 3 | Y (9,015) | Y (2,015) | Y (1,905) | Y | Y (retailers) | Y (~10k) | N (~124) | N (pre-launch) | L | L (needs customers) | A1/A3 review engine + Auto request flow |
| T2 | Independent review platform active | 2 | N | Y | Y | Y | ? | Y | Y | N | M | S | Owner (Trustpilot free profile) + Auto invites |
| T4 | Creator/UGC in ads (≥ 100 partnership ads) | 3 | Y (278) | N (22) | Y (1,389) | Y (1,528) | N (11) | ? | Y (114) | N | L | L (needs creators) | Owner + marketing |
| T5 | Press or retail credibility | 2 | N | Y | Y | Y | Y | ? | Y (Boots) | N | L | L | Owner (PR seeding, after G2) |
| T6 | Only evidence-backed claims | 2 | Y | P ("clinically tested") | N ("0% damage") | N ("dermatologist approved" in a listing title) | Y (footnoted) | ? | P (253-person study) | Y (A7: no claims) | 0 (we do better) | — | — |
| **Store UX** |||||||||||||
| U1 | Delivery + returns line next to the buy button | 3 | Y | Y (banner) | ? | N | Y (banner) | Y | Y | Y (PR #2 buy box) | 0 | — | — |
| U2 | Delivery-date estimate on the product page | 2 | Y (cut-off banner) | ? | ? | ? | ? | ? | ? | Y (DeliveryEstimate, PR #2) | 0 | — | — |
| U3 | Price, rating, colour, CTA all above the fold on a phone | 3 | Y | ? | ? | ? | ? | ? | ? | P (built; not phone-tested, no rating yet) | S | S | Owner phone check → A3 |
| U4 | Express wallets + guest checkout | 2 | ? | ? | ? | ? | ? | ? | ? | P (guest checkout yes; Apple/Google Pay not confirmed) | S | M | A2 |
| U6 | No fake urgency, no permanent "was" prices | 2 | P (mask "save 52%") | N | P (sitewide % off) | N (timers) | P (sales) | N ("reg" prices) | Y | Y | 0 (we do better) | — | — |
| **Marketing** |||||||||||||
| M1 | Meta ads live 30+ days, many variants | 3 | Y | Y | Y | Y | Y | ? | Y | N (after G1, D-003) | L | L | Owner + marketing |
| M2 | TikTok Shop presence | 2 | ? | ? | Y | Y | ? | ? | ? | P (channel built and off; listings drafted) | M | M | Owner (account, after F1-03) + A1 |
| M3 | Creator / affiliate programme | 3 | P | N | Y | Y | Y | ? | Y | N | L | M | Owner + marketing |
| M5 | Email capture + welcome flow | 3 | ? | ? | Y (free welcome kit) | ? | Y (15% first order) | ? | ? | P (welcome 1–3 drafted; checkout opt-in; no pop-up; waitlist not built) | M | M | A4 + A7 + Auto |
| M6 | SEO guides / comparison content | 1 | Y (comparison table) | ? | ? | Y (advertorials) | ? | ? | Y (blog) | P (2 articles drafted) | S | M | A7 |
| **Retention** |||||||||||||
| R1 | Post-purchase care + review-request flow | 2 | ? | ? | ? | ? | ? | ? | ? | N (planned) | M | M | A7 copy + Auto |
| R2 | Regular range launches / drops | 2 | Y | Y | Y | Y | Y | ? | Y | P (plan in `reformed.md` §3) | M | S per drop | Owner + A7 |
| R3 | Wholesale / retail stockists | 1 | N | Y | Y | Y | Y | ? | Y | N (after G2) | L | L | Owner, later |

**Evidence keys (all checked 2026-12-05):**
- [E1] quince.com/uk/home/silk-pillowcase
- [E2] drowsysleepco.com; trustpilot.com/review/drowsysleepco.com
- [E3] trustpilot.com/review/mykitsch.com (the brand's reply confirms polyester satin)
- [E4] uk.blissy.com
- [E5] slipsilkpillowcase.co.uk
- [E6] pandalondon.com; reviews.co.uk (mypandalife-com)
- [E7] silkelondon.com; theindustry.beauty (13 Nov 2026)

Ad and partnership counts: admanage.ai/ad-library/<brand> (third-party mirror of the Meta Ad Library). Where no key is shown, the source is the same brand's row in `competitors.md`.

## 2. Parity scores (0–100)
**Formulas** (s = 1 for Y, 0.5 for P, 0 for N; w = weight; rows marked "?" are skipped):
- **Our parity vs competitor X** = Σ (w × s_X × s_us) ÷ Σ (w × s_X) × 100, over the practices X does (Y or P).
  - It answers: "of what X does well, how much do we do?"
- **Self-score** = Σ (w × s) ÷ Σ w × 100, over the rows that are known for that brand.
  - Not comparable across brands with low coverage.

| Competitor | Rows known | Their self-score | **Our parity vs them** |
|---|---|---|---|
| Quince | 26/30 | 79 | **60** |
| Drowsy | 19/30 | 64 | **48** |
| Kitsch | 20/30 | 86 | **42** |
| Blissy | 19/30 | 81 | **38** |
| Slip | 18/30 | 90 | **57** |
| Panda London | 11/30 | 85 | **66** |
| SILKE London | 18/30 | 83 | **50** |
| Us (absolute, all 30 rows) | 30/30 | **52** | — |

**Read this as:**
- We already match the leaders on **offer and store basics**: ladder, bundles, threshold, gift options, delivery line and promise, honest pricing.
- We trail on **proof and reach**: reviews, creators, ads, TikTok Shop, retail. Those need real customers and time, and **can't be faked** (DMCC).
- The gap to Blissy and Kitsch (38–42) is almost all creator and ad volume.

**Recompute:** update the Y/P/N cells, then run the formula. A copy of the calculation (a 30-line Python list) is in `handover/notes/research-inspiration.md` §7.
