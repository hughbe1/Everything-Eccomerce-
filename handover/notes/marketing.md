# Notes from the marketing agent (2026-12-04)

## What was built (all drafts, nothing posted or sent)
- `marketing/FUNNELS.md`: pre-launch, always-on and founder funnels with stages, KPIs and targets, 3 drop-off risks + fixes each, and dated sources
- `marketing/CONTENT-CALENDAR.md`: 7 Dec 2026 – 3 Jan 2027 (FOUNDATION weeks 1–3 + launch week), each post with slot, platform, pillar, hook, format and owner time
- `marketing/posts/build-in-public/`: README + BIP-01…BIP-12 (X/Threads, LinkedIn, ≤ 45 s talking-head script, visual, pre-post checks). BIP-11 and BIP-12 are templates that need real data
- `marketing/posts/brand/`: README (compliance block), `videos.md` (V01–V10), `carousels.md` (C01–C05)
- `marketing/email/`: flow setup + PECR checklist + welcome + 5 pre-launch + launch-day email
- `marketing/POSTING-SOP.md`: 45-minute batching rhythm, tools (free tiers, prices dated or marked re-verify), pre-post checklist, weekly scorecard

## Owner decisions needed (proposed; nothing decided)
| ID | Question | Recommendation | Needed by |
|---|---|---|---|
| M-1 | Where does brand content go before the name is chosen? | Post week-1 silk content on your personal account as "I'm building a silk brand"; move to brand handles the day F2-01 is done. Alternative: decide the name in week 1 | Sun 6 Dec |
| M-2 | Waitlist perk | 24-hour early access for the waitlist, no discount (keeps "same price for everyone" clean for the dice promotion) | Before email 1 goes live |
| M-3 | Dice promotion start and end dates | Promotion must state dates (CAP 8.17, `10-legal-ops` §2b). Suggest launch day → 31 Mar 2027, then review with D-015's 200-order check | Before email 4 (17 Dec) |
| M-4 | Publish monthly roll stats ("X orders, Y sixes, all paid") | Yes: transparency is the marketing, and it fits the data-company story. Aggregated counts only | First month after launch |
| M-5 | Launch date | Calendar pencils Tue 29 Dec. Alternative Tue 5 Jan: everyone is back from holidays and January "sleep reset" demand starts (`landscape.md` §3); also more slack if samples are late | End of week 2 |
| M-6 | Will you be on camera? | Yes for talking heads (founder content converts on trust). If not: voice-over + screen recordings for BIP, hands-only for brand videos. AI presenters optional, never as customers | Sun 6 Dec |
| M-7 | Share ADHD publicly (BIP-09)? | Your call. BIP-10 is the swap if not | Before week 2 |

## Proposed DECISIONS rows (coordinator: add with the next free D-IDs, status Proposed)
| Date | Decision | Why | Alternatives | Revisit when |
|---|---|---|---|---|
| 2026-12-04 | Run two separate audiences: the store (sleep buyers) and the founder brand (build-in-public, future data-API buyers), with separate email lists and separate targets | Build-in-public audiences often don't match product buyers (Indie Hackers, Shopify Community, searched 2026-12-04); mixing them hides what works | One combined account and list | After 8 weeks of founder posting: compare newsletter sign-ups and founder-UTM orders |
| 2026-12-04 | No referral prizes on the waitlist; plain share link only | A referral prize is a second promotion needing its own CAP s.8 terms; keep one promotion (the dice) | Harry's-style tiered referral rewards | Waitlist > 1,000 or after launch |
| 2026-12-04 | "I rolled a 6" reposts: real customers only, written permission stored, never incentivised (or #ad if ever incentivised), never AI-made | DMCC fake-review ban, L-002, L-004 | Paid creators re-enacting wins | — |
| 2026-12-04 | Marketing tools for weeks 1–4: free tiers only (CapCut, Canva, Buffer, Metricool, Klaviyo) | £0 until a task needs more; prices in `marketing/POSTING-SOP.md` §3 | Paid scheduler or AI video tool now | First monthly tool audit |

## Proposed LEARNINGS rows (coordinator: next free L-IDs)
| Date | Tags | Outcome | Learning | Evidence | Applies when |
|---|---|---|---|---|---|
| 2026-12-04 | `store:all` `stage:tools` | ⚠️ Gotcha | www.shopify.com and www.klaviyo.com don't resolve from the cloud session (DNS blocked), so case studies and benchmark pages there must be read in a browser or the hosts allowed | Failed WebFetch 2026-12-04 | Marketing/benchmark research in cloud sessions |
| 2026-12-04 | `store:sleep` `stage:creative` | ⚠️ Gotcha | The angle-bank hook "Less friction = less bedhead" (S2) and "£149 at a luxury brand, here's what you're paying for" (S1) are outcome/competitor-cost claims we can't evidence → replaced by show-don't-claim demo (V06) and our own cost breakdown (V03) | `marketing/posts/brand/videos.md` review vs `10-legal-ops` §2 | All sleep creative |

## Requests for other agents (via the coordinator)
- **A4 (waitlist):** use the consent wording in `marketing/email/00-README-flow-and-compliance.md`; store `utm_content` too (we tag each post); show a plain "share this page" link on the thank-you state (no prizes). No subscriber counts (already in brief).
- **A2/A3 (dice + thank-you page):** a share card for *any* roll (e.g. "I rolled a 4 at {{BRAND_NAME}}"), generated without personal data, with the terms line small at the bottom. The roll email should include "want to share? we'll never repost without asking".
- **A7 (content):** overlap: A7 drafts a launch email + 3 welcome emails in `content/email/`. Suggest `marketing/email/` is the waitlist/pre-launch marketing sequence and `content/email/` covers storefront/transactional emails; coordinator to pick one source for Klaviyo. Also please include a short "significant terms" block in the promotion T&Cs that marketing can paste verbatim.
- **A5 (data):** a `content_posts` table (post_id, script, hook_id, platform, posted_at, views, avg_watch, shares, saves, profile_visits, link_clicks) so hook results become structured data for the future benchmarks product.

## Owner tasks created (≤ 45 min each)
- [ ] ⚡ Decide M-1, M-6 (10 min) · by Sun 6 Dec
- [ ] Set up Canva template, CapCut, Buffer free, Metricool free (45 min) · `POSTING-SOP.md` §3
- [ ] Batch 1: film BIP-01/03/05 + voice-overs for V01/V02/V10 (45 min)
- [ ] ⚡ Put the "filming box" together: tripod, linen sheet, dice, hair extension (15 min)
- [ ] Klaviyo: free account, import the waitlist list, build flow emails 1–3 from `marketing/email/` (45 min) · after A4 is live
- [ ] Decide M-2, M-3 before 17 Dec; M-5 by end of week 2
- [ ] Every Sunday: 20-min weekly numbers + 45-min film block
