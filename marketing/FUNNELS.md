# Marketing Funnels: sleep store ({{BRAND_NAME}}, working name Evenfall) + founder brand

> Owner: marketing agent drafts, owner approves. Written 2026-12-04. Status: **DRAFT, nothing posted.**
> KPI names and formulas come from `knowledge/08-analytics-dashboards` §2. Gates come from `knowledge/00-strategy` §3.
> Sources are numbered [S#] and listed at the bottom. Anything marked **(assumption)** is our own starting guess with no
> external source: replace it with our real number after 2 weeks of data, and log the change in `learnings/LEARNINGS.md`.

## 0. The three funnels on one page
```
A) PRE-LAUNCH        sleep/silk videos + build-in-public posts ─► waitlist page ─► welcome + 5 pre-launch emails ─► launch email ─► first order
B) ALWAYS-ON         short video · SEO · Merchant Center · (paid, after G1) ─► product page ─► basket/checkout ─► dice roll
                     ─► "I rolled a 6" share (real customers, opt-in) ─► post-purchase emails ─► real review ─► repeat / gift order
C) FOUNDER AUDIENCE  build-in-public posts ─► follow ─► founder newsletter ─► (some) customers · (later) data-API waitlist
```
**Rule that ties them together:** every link carries UTMs (`utm_source={platform}&utm_medium=organic&utm_campaign=sleep_{funnel}_{week}&utm_content={post_id}`),
and the waitlist form stores `source` + UTMs (A4 spec in `handover/HANDOVER.md`). Without that we can't tell which funnel fed the list.

---

## A) Pre-launch funnel (weeks 1–3 of `FOUNDATION.md`)

| # | Stage | Channel | Content type | KPI (formula) | Target | Why this target |
|---|---|---|---|---|---|---|
| A1 | Attention | TikTok, IG Reels, YT Shorts (same 9:16 video, native upload) | Silk education, "label check", behind-the-scenes samples, honest "we're not open yet" | Views per post; **breakout post** = views ≥ 3× account median | ≥ 1 breakout post by end of week 3; 20–30 posts in total | G1 gate wording [S0] |
| A2 | Attention (founder) | X, Threads, LinkedIn, + 1 talking-head video/week | Build-in-public (`posts/build-in-public/`) | Impressions, profile visits | Grow week on week (no fixed number yet) | (assumption) |
| A3 | Interest | Bio link / pinned comment → waitlist page | One link only, UTM-tagged | Link clicks ÷ profile visits | ≥ 5% **(assumption)** | Replace after week 2 |
| A4 | Sign-up | Waitlist page (A4 build) | Promise, set at £59, honest dice-roll teaser, momme/6A explainer, unticked consent box | **Email list growth** = new subscribers/week [S0]; page sign-up rate = sign-ups ÷ unique visitors | ≥ 100 sign-ups before launch (G1) ; page sign-up rate ≥ 20% **(assumption)** | G1 [S0] |
| A5 | Warm-up | Email (Klaviyo free tier, re-verify limits) | Welcome + 5 pre-launch emails (`email/`) | Click rate (clicks ÷ delivered); unsubscribe rate | Click ≥ 6.5% (Klaviyo 2026 welcome average) [S1]; unsubscribes < 1% per send **(assumption)** | Opens are inflated by Apple Mail privacy, so we judge on clicks [S1] |
| A6 | Launch | Email + all socials same hour | Launch-day email (`email/07-launch-day.md`) + 1 video + 1 BIP post | Placed-order rate = waitlist orders ÷ waitlist recipients | 5% of the waitlist orders in launch week **(assumption)**; Klaviyo top welcome flows reach ~10% placed-order rate [S1] | 100 sign-ups × 5% = 5 orders = the G1 "≥ 5 organic orders" line [S0] |
| A7 | First order | Store checkout | — | **CVR** = orders ÷ sessions | 1.5–3% overall; warm waitlist traffic should beat it [S0] | KPI table [S0] |

**What successful brands do here (strategy only, no assets copied):**
- **Harry's** reportedly collected ~100,000 emails in one week before launch with a share-your-link waitlist [S2]. Our version: a plain "share this page" link on the thank-you screen. **No prizes for referrals**: a referral prize is a second promotion with its own CAP Code s.8 terms, which we don't need yet.
- **Huel** grew from a small, loyal early community (the "1,000 true fans" idea) before paid scale [S3]. Our version: talk to the first 100 sign-ups like people (reply to every email reply, ask one question in email 1).
- **Pre-launch guides** recommend 5–7 launch emails: 2–3 before, 1–2 on the day, 2 follow-ups [S4]. We use welcome + 5 pre-launch + launch day + (post-launch follow-ups live in funnel B).
- **Free channels win before launch:** paid ads rarely pay back for a waitlist because there is nothing to buy yet [S5]. That matches D-003 (no paid before G1).

**3 biggest drop-off risks (pre-launch) and the fix**
1. **Views but no clicks (A1 → A3).** Sleep videos get watched, nobody leaves the app. *Fix:* every brand video ends with one spoken CTA ("the list for the first batch is in my bio"), pinned comment with the link, and the same link in the bio. Measure link clicks weekly; if < 2% of profile visits by week 2, test a stronger reason to join: email 1 is the "label checklist" guide (real value, not a discount).
2. **Brand handles don't exist until the name is chosen (mid week 2).** Week-1 brand content has nowhere to live. *Fix (owner decision M-1 in `handover/notes/marketing.md`):* post week-1 silk content on the founder account as "I'm building a silk brand"; move to the brand account the day the name is chosen. Or decide the name in week 1.
3. **Launch lands in the Christmas gap (week 3 = 21–27 Dec).** The list goes cold over the holidays, and the pre-Christmas gifting peak [S6] is missed because no stock ships before 25 Dec. *Fix:* say it honestly ("not in time for Christmas, and we won't pretend otherwise"), aim the story at the **January "sleep reset"** (A5 angle; January demand per `stores/sleep/competitors/landscape.md` §3), and keep a light email (email 4) going out in Christmas week so the list stays warm.

---

## B) Launch and always-on funnel

| # | Stage | Channel | Content type | KPI (formula) | Target | Source |
|---|---|---|---|---|---|---|
| B1 | Discovery (free) | TikTok / Reels / Shorts | Brand scripts V01–V10, carousels C01–C05 | Breakout rate (posts ≥ 3× median ÷ posts) | ≥ 1 in 10 posts | G1 wording [S0] |
| B2 | Discovery (free, slow) | SEO: collection + guides | "silk pillowcase UK", "22 momme", "sleep gift set" pages (A7 owns copy) | Impressions + clicks in Search Console | Growing month on month; SEO "compounds slowly (months)" | `knowledge/12-seo` §1 |
| B3 | Discovery (free, fast) | Google Merchant Center free listings | Clean feed: brand + product type + key attribute | Clicks from Shopping tab | Live within days of launch | `knowledge/12-seo` §1 |
| B4 | Discovery (paid, **only after G1**) | Meta + TikTok, organic winners first | 3–6 creatives × ≥ 2 angles | Hook rate (3-s views ÷ impressions); link CTR | Hook ≥ 20%; CTR ≥ 0.8% Meta / 0.5% TikTok (kill below) | `knowledge/06-paid-ads` §3 |
| B5 | Consideration | Product page | Spec-led PDP, total price with delivery, dice terms block (CAP 8.17) | **Add-to-cart rate** = sessions with ATC ÷ sessions | 6–10% | [S0] |
| B6 | Purchase | Checkout (Stripe + PayPal) | — | Checkout → purchase; **CVR** | ≥ 40% checkout→purchase (`06` §3); CVR 1.5–3% | [S0] |
| B7 | **Dice-roll moment** | Thank-you page + roll email | Animated reveal of the server-side roll; share card for any roll (not just 6s) | Share-button clicks ÷ orders; win rate | Win rate ≈ 16.7% ± noise (weekly audit, `10-legal-ops` §2b); shares ≥ 5% of orders **(assumption)** | §2b |
| B8 | "I rolled a 6" loop | Customer's own socials → our repost | Real customers only; repost only with written consent (DM "yes, you can repost" saved to file); never scripted, never paid unless labelled #ad | Consented reposts/month | Any real ones. Never fake one, never use an AI person as a "winner" | DMCC fake-review ban, L-002, L-004 |
| B9 | Post-purchase | Email flow 4 (`knowledge/09-retention` §2) | Thanks · how to wash silk · review ask at day 10–14 | Review rate = reviews ÷ delivered orders | ≥ 10% **(assumption)** | Review ask timing `09` §3 |
| B10 | Proof | Product page reviews | Real reviews only, incentives never tied to a positive review | Count + average | Show an honest "we're new" block until real reviews exist | `stores/sleep/competitors/reformed.md` §2 |
| B11 | Repeat / gift | Email flows 5–6; monthly drops (Reformed cadence) | Colour drop, scrunchies, gift sets for Mother's Day (March) | **Repeat rate (90-day)** = customers with 2+ orders ÷ customers; **AOV** | > 15% repeat; AOV grows via 2-set tier | [S0]; cadence from `reformed.md` §3 |
| B12 | Health check | Store | — | **Refund/return rate** = refunded orders ÷ orders | Sleep < 5% (dice refunds counted separately as promotion cost) | [S0] |

**What successful brands do here (strategy only):**
- **Blissy** (US silk) pairs creator demos with TikTok Shop affiliate commissions, so creators earn per sale [S7]. **Slip** reportedly leans on paid influencers [S8] (vendor blog, treat with caution). Our version once G1 passes: gift real sets to UK micro-creators, #ad on everything, no script that claims results.
- **Drowsy** broke out through beauty-editor seeding and gift-set structure (`landscape.md` §2). Our version: 10 sets to UK beauty/sleep writers once samples pass.
- **Aeyla / SleepyDeepy** own "best X UK" comparison guides that rank (`landscape.md` §2). Our version: owner's SEO skill + A7's keyword map.
- **Reformed** gives email and social something new to say each month (`reformed.md` §3). Our version: one drop a month (colour, then add-ons, then gift sets).
- **Huel** found referrals fell by more than half over several years and had to rebuild them deliberately [S9]. Lesson: the share loop needs constant care; it won't run itself.

**3 biggest drop-off risks (always-on) and the fix**
1. **Product page → basket (B5).** New brand, no reviews, £59 for silk people can buy for £25 on Amazon. *Fix:* lead with the four numbers on the label (momme, grade, fibre, care), show the certificate number (only once verified), state ship-from and delivery date, and a comparison table against *categories* ("luxury silk brands" / "budget satin"), never named brands. ATC < 4% → product page checklist (`03-store-build`).
2. **Dice roll read as a gimmick or as gambling.** Some shoppers distrust "free order" claims; regulators care about honest odds. *Fix:* always say "1 in 6 chance", same price for everyone, significant terms next to every mention (`10-legal-ops` §2b), and publish a monthly roll count ("this month: X orders, Y sixes") once there is data (proposed decision M-4). The transparency *is* the marketing.
3. **One order, then silence (B9 → B11).** Silk has no consumable to reorder. *Fix:* gifting is the repeat engine (birthdays, Mother's Day, Christmas 2027): ask in the post-purchase email "who else would like one?" and offer the 2-set tier (£110) honestly; monthly drops give a reason to email.

---

## C) Build-in-public founder funnel

| # | Stage | Channel | Content type | KPI (formula) | Target | Source |
|---|---|---|---|---|---|---|
| C1 | Posts | X, Threads, LinkedIn (+ 1 talking-head/week on TikTok/Reels) | 12 drafts in `posts/build-in-public/`, then weekly "what shipped / what broke" | Impressions; replies (more useful than likes) | 3 posts/week; ≥ 3 genuine replies per post by week 4 **(assumption)** | — |
| C2 | Follow | Same | Consistent series name ("Building a shop with AI agents, week N") | Follower growth/week | Up week on week | (assumption) |
| C3 | Newsletter | Separate founder list (not the store list: different consent, different purpose) | Weekly or fortnightly "build log": decisions, numbers, mistakes | Sign-ups/week; click rate | 2% of post readers who click convert to sign-up (founder self-report) [S10] | [S10] |
| C4 | Customers (some) | Store link in the newsletter footer, never the main ask | — | Orders with `utm_campaign=founder_*` | Track only, no target | — |
| C5 | Data-API interest (later) | "Join the benchmark waitlist" form, only once we have ~6 months of multi-store data | Aggregated, anonymised benchmarks only (`08-analytics-dashboards` §4b) | Waitlist sign-ups with company + role | Track only | §4b |

**What the evidence says:** audience-first founders can pre-sell (one founder ran a weekly newsletter for 100 weeks, then validated with paid pre-orders [S11]), but the
failure mode is real: one founder got "real reach and basically zero signups" after 8 weeks of build-in-public [S12], and Shopify's community warns the audience
often doesn't match the customer [S13]. Personal, problem-focused founder posts outperform generic progress updates [S11, S14].

**3 biggest drop-off risks (founder funnel) and the fix**
1. **Wrong audience.** Build-in-public attracts founders and developers, not people who buy silk. *Fix:* treat C as its own funnel with its own goal (newsletter + future data customers), and judge it on newsletter sign-ups, not silk orders. Never pad sleep-store targets with founder-audience numbers.
2. **Reach with no next step** [S12]. *Fix:* every post ends with one ask that fits it: "I post the decision log every Friday, link in bio" (newsletter), not "buy my silk".
3. **Hype or claims we can't back.** Posting "AI built my store in 3 weeks" invites scrutiny and breaks our honesty brand. *Fix:* only post things in the repo (decision log, plan, prototype, numbers we actually have). Revenue posts only from real Stripe numbers. Every post passes the checklist in `POSTING-SOP.md` §4.

---

## Sources (searched 2026-12-04; summaries via web search, pages not opened unless noted)
- [S0] Internal: `knowledge/08-analytics-dashboards` §2 KPI table; `knowledge/00-strategy` §3 gates (both reviewed 2026-12-02).
- [S1] Klaviyo blog citing its 2025 benchmark report (welcome emails: 51% average open, top performers ~15% click and ~10% placed-order rate) and its 2026 Omnichannel Benchmarks (welcome average click 6.5%, top 13.3%); also notes Apple Mail inflates opens. https://www.klaviyo.com/blog/converting-welcome-emails and https://resources.klaviyo.com/2025-benchmark-report-us/p/1 . **Couldn't open: klaviyo.com is blocked by this environment's network**; figures from search summaries, re-verify.
- [S2] Viral Loops, product launch email examples (Harry's ~100k emails in a week via referral waitlist). https://viral-loops.com/blog/product-launch-email-examples/
- [S3] Medium, "How using the concept of 1000 true fans transformed Huel". https://medium.com/@mikejstevens_42224/how-using-the-concept-of-1000-true-fans-turned-huel-from-a-side-hustle-into-an-international-brand-465774b43a66 (opinion piece).
- [S4] Mailpro, product launch email campaign (5–7 emails: 2–3 pre, 1–2 launch day, 2 follow-ups). https://www.mailpro.com/blog/product-launch-email-campaign
- [S5] DEV Community founder's guide to waitlists (paid rarely works pre-launch; free distribution for the first 500–1,000 sign-ups). https://dev.to/sclaydon/how-to-build-a-waitlist-for-your-startup-founders-guide-3apb
- [S6] Internal: `stores/sleep/competitors/landscape.md` §3 (silk searches peak in December), researched 2026-12-02.
- [S7] Influencer Marketing Hub on Blissy creators + TikTok Shop affiliates. https://influencermarketinghub.com/how-blissy-turned-silk-pillowcases-into-beauty-brand-powered-creators/
- [S8] 8x.social, silk sleep accessories UGC strategy (Slip ~70% paid-influencer reach; vendor estimate, unverified). https://www.8x.social/en/blog/silk-sleep-accessories-ugc-creator-strategy
- [S9] Search summary of an agency case study on Huel referrals (fell by more than half; agency's own account) and startups.co.uk on Huel. https://startups.co.uk/news/what-made-huel-successful/
- [S10] Indie Hackers founder log (newsletter sign-up ~2% of article readers, SaaS, self-reported). https://www.indiehackers.com/post/how-to-turn-built-in-public-content-into-real-customer-interest-afrdRUcA1M5MOR5YDnAA
- [S11] eCommerce Fastlane, "Sell out your first batch in 30 minutes by building an audience" (founder newsletter 100 weeks → pre-orders). https://ecommercefastlane.com/?p=194941
- [S12] Indie Hackers, "8 weeks of building in public got me real reach and basically zero signups". https://www.indiehackers.com/post/8-weeks-of-building-in-public-got-me-real-reach-and-basically-zero-signups-here-is-what-i-think-i-got-wrong-1e86d6ca39
- [S13] Shopify Community thread on documenting the build journey. https://community.shopify.com/t/is-documenting-my-journey-of-building-my-app-a-good-idea/336062/1
- [S14] Modern Retail, brand Substacks showing results (June 2026; founder's personal post was the most-read). https://www.modernretail.co/marketing/brand-substacks-are-starting-to-show-real-results/
- UK context: Grind's DTC grew bigger than its cafés (City A.M.) https://www.cityam.com/?p=2080618 ; By Ellie, UK founder-led TikTok beauty brand (D2C Diaries podcast) https://www.buzzsprout.com/2307128/episodes/17389304-how-ellie-carlile-turned-30m-tiktok-views-into-a-7-figure-beauty-brand
- **Not reachable from this environment (2026-12-04):** www.shopify.com (Cotto pre-launch sell-out case study, Grind DTC case study, Feel Goods TikTok case study) and www.klaviyo.com. Open them in a browser if you want the detail, or allow the hosts in environment settings (see L-007).
