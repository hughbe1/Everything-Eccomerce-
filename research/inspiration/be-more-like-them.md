# Be more like them, and better: top 15 actions

> Agent A8, 2026-12-06. Built from `parity.md` (the gaps) and `unit-economics.md` (what makes money).
> How the ranking works:
> - **Impact** 1–5: how much it closes a weighted parity gap, or protects margin.
> - **Effort**: 1 = ≤ 45 min for the owner, 2 = one agent session, 3 = several sessions.
> - **Rank = impact ÷ effort**; ties go to whatever unblocks other work.
> Every task fits one owner sitting (≤ 45 min) or one agent session.
> **Honesty rule:** reviews, UGC, creator posts, ad longevity and press come only from real customers and real time. No fake reviews, counts, timers or "was" prices (DMCC, L-004). Where an action needs real customers, it says so, and the action is to *build the machine*, not to fake the output.

| Rank | Action | Closes (parity row) | Who | Time | Impact | Effort | Score | Needs real customers? | Done when |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Send the RFQ (`suppliers.md` §5) to Taihu Snow, Daranfang and Jiaxin. Include curler, bonnet, scrunchies, **MOQ per colour** and the OEKO-TEX certificate number | P2, P5, margin | Owner | 30 min | 5 | 1 | **5.0** | No | 3 messages sent; replies logged in `suppliers.md` |
| 2 | Phone check: open PR #2's product page and Quince UK's side by side on your phone. Note what is above the fold on each, then send the list to A3 | U3 | Owner | 30 min | 4 | 1 | **4.0** | No | List of fixes sent to A3 |
| 3 | Create a free Trustpilot business profile under the brand name (once chosen). Turn on automatic invites only after delivery | T2 | Owner | 20 min | 4 | 1 | **4.0** | Profile no; reviews yes (real buyers only) | Profile live; invite trigger noted for automation |
| 4 | Write a 30-name UK creator list (hair, sleep, "that girl" routines, 2k–50k followers) and a gifting brief: free product, **#ad** shown, no outcome claims, no script beyond the facts | T4, M3 | Owner | 45 min | 4 | 1 | **4.0** | Needs samples to send; posts are the creators' own | List + brief saved in `marketing/` |
| 5 | When samples land, film 3 founder videos: "what momme means" (weigh the case), the burn test (silk vs satin), and the label close-up | M6, T4 (own content) | Owner | 45 min | 4 | 1 | **4.0** | No (our own content) | 3 videos posted from the personal account (Q5 in T3-HANDOVER/03) |
| 6 | Add a "Made in / ships from / certificate" spec block to every product page (placeholders until samples verify the details) | P2, P3 | A7 | 1 session | 3 | 1 | **3.0** | No | Copy merged; certificate shown only once verified |
| 7 | **Review engine:** request at day 10 after delivery; show reviews only from verified orders; show a "We're new" block until there are ≥ 5 | T1, R1 | A1 + A3 (+ Auto for sending) | 1 session | 5 | 2 | **2.5** | **Yes.** The engine is built now; the reviews come from customers | Review request fires in the test environment; no review UI shows fake or placeholder stars |
| 8 | Waitlist with email capture, consent and an early-access perk (no discount) | M5 | A4 | 1 session | 5 | 2 | **2.5** | No | Live on a temporary URL, saving to Supabase |
| 9 | Back or reword the "Most chosen" tag before launch (D-027 flag) | T6, U6 | Owner | 5 min | 2 | 1 | **2.0** | Backing it needs sales data | Decision logged |
| 10 | Monthly 30-minute competitor routine: Meta Ad Library for the 6 brands, TikTok Shop top sellers, new 1–3★ themes. Log it in `competitors.md` | M1 (learning) | Owner | 30 min / month | 2 | 1 | **2.0** | No | First run logged |
| 11 | Turn on Klarna and Apple/Google Pay through Stripe at checkout | O4, U4 | A2 | 1 session | 3 | 2 | **1.5** | No | Test payments pass with each method |
| 12 | Seed the silk hair range in Medusa (curler £25, bonnet £29, Overnight Hair Set £49) once quotes confirm margin | P5 | A1 | 1 session | 3 | 2 | **1.5** | No | Products in the seed file, tagged for the TikTok channel |
| 13 | Post-purchase emails: care guide (day 2), review request (day 10), "complete the set" (day 21; honest prices) | R1, M5 | A7 copy + Auto | 1 session | 3 | 2 | **1.5** | Sends need customers | Copy merged; flow spec in content/email |
| 14 | TikTok Shop listing pack: curler, mask, Pair, Hair Set. Titles without claims, spec bullets, 9:16 image list. **No dice** (D-031) | M2 | A7 (+ A1 channel) | 1 session | 3 | 2 | **1.5** | Needs the company registered (F1-03) to list | Listings in `content/marketplace/` |
| 15 | Record the dice cost per order in the data layer (sixes × refunded value), so break-even ROAS uses real numbers | margin | A5 | 1 session | 3 | 2 | **1.5** | Real orders | View/report spec in `data/` |

**Not on the list on purpose:**
- Paid ads (wait for G1, D-003).
- Wholesale and press (wait for G2).
- A 365-day or 60-day returns window. Quince's and Drowsy's long windows are a real trust device, but the owner chose 14 days (D-018). If the conversion data after launch suggests it, propose an EXP: 14 vs 30 days on unused items.

## Where we already beat them (keep it that way)
- **Honest pricing:** no permanent "was" prices or timers. Drowsy, Blissy, Panda and Slip all use them.
- **Evidence-only claims:** our product copy makes none (A7). Kitsch and Blissy make claims we couldn't back.
- **A cheaper free-delivery threshold than Slip or SILKE** (£35 vs £50 / £55), gift options, and a delivery-date estimate on the product page.
