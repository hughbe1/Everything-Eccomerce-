# Hosting costs (checked 2026-12-05)

> Target: **≤ £40/month at launch** (D-016; revisit trigger is > £60/month).
> Exchange rate used: **$1 = £0.772** (ECB reference rate 2026-12-04, via api.frankfurter.dev). Vendors bill in USD; your bank adds its own FX fee.
> Prices change. Anything here older than 6 months: re-verify before paying.

## 1. Verdict (updated for D-032: Hetzner replaces Railway)
| Setup | £/month | Within £40? |
|---|---|---|
| **Waitlist phase (weeks 1–3)**: Vercel Pro + Supabase Free | **≈ £15** | ✅ |
| **Launch, recommended**: Vercel Pro (storefront + waitlist) · Supabase Pro (database, managed backups) · **one Hetzner server** with Coolify running Medusa server + worker + Redis **and** staging | **≈ £44** | ❌ by ≈ £4 |
| Option H1: also move storefront + waitlist onto the Hetzner server (drop Vercel) | ≈ £29 | ✅ |
| Option H2: keep Vercel, move Postgres onto Hetzner too (drop Supabase), backups to Hetzner Object Storage | ≈ £30 | ✅ (owner runs the database) |
| Option H3: everything on Hetzner | ≈ £15 | ✅ (most upkeep, one point of failure) |
| *For reference: the old Railway plan* | *≈ £44 (≈ £49 with staging)* | ❌ |

Rates: **$1 = £0.772**, **€1 = £0.834** (ECB reference rates 2026-12-04, via api.frankfurter.dev). Hetzner prices are ex VAT; as a UK customer we shouldn't be charged German VAT (check the first invoice).

**What Hetzner changes:** about the same money as Railway at launch (≈ £9.40 vs ≈ £9.30), but it's a fixed price with lots of headroom. The 8 GB server also holds staging, and the bill doesn't grow with traffic until we outgrow the box. The two big fixed costs are still Vercel Pro (Hobby bans commercial use) and Supabase Pro (the only way to get managed backups). Why we keep both: §4.

**Owner decision still open:** £44 vs £40 (see `handover/notes/infra.md`, "Ask the owner"). The recommendation is still ≈ £44. If £40 is a hard cap, Option H1 is the cleanest saving.

## 2. Line by line (launch, recommended)
| Item | Plan | Price | £/mo | Notes |
|---|---|---|---|---|
| Vercel | Pro, 1 seat, hosts **both** storefront and waitlist | $20 | 15.44 | Includes $20 usage credit |
| Supabase production | Pro org, Micro compute, **Central EU (Frankfurt)** | $25 | 19.31 | $10 compute credit covers Micro. Daily backups, 7 days |
| Supabase staging | Separate **Free** org | $0 | 0 | Pauses after 1 week idle; fine for staging |
| Hetzner server | **CX33**: 4 vCPU, 8 GB RAM, 80 GB NVMe, 20 TB traffic, Nuremberg | €8.99 | 7.50 | Runs Coolify, Medusa server, worker, Redis, plus staging |
| Hetzner backups | Daily server backups, 7 kept | €1.80 (20% of server) | 1.50 | Covers Coolify settings and Redis; the database is on Supabase |
| Hetzner IPv4 | Primary IPv4 | €0.50 | 0.42 | |
| Coolify | Self-hosted on the same server | free (Apache-2.0) | 0 | Coolify Cloud would be $5/mo; not needed |
| Cloudflare | Free plan: DNS, SSL, CDN | $0 | 0 | |
| Cloudflare R2 (images, if used) | Free tier | $0 | 0 | |
| Resend (order emails) | Free | $0 | 0 | 3,000/month, **100/day** |
| Metabase (dashboards) | Open source, Coolify service on the **same** server, 1 GB heap | free | 0 | Move to a CX23 (≈ £6.41/mo) if memory stays > 80%. See `METABASE.md` |
| Uptime check | GitHub Actions schedule (`.github/workflows/uptime.yml`) | $0 | 0 | Free minutes on this repo |
| **Total** | | | **≈ 44.17** | |

Server sizing is an **estimate**. Medusa server ≈ 0.5 GB, worker ≈ 0.4 GB, Redis < 0.1 GB, Coolify ≈ 0.5–1 GB, staging ≈ 0.6 GB, Metabase ≤ 1.5 GB (capped), and a Medusa build briefly needs 2–3 GB. That fits 8 GB, with less room once Metabase is on (stop staging during heavy weeks); 4 GB (CX23) would be tight during builds. Check Coolify's server graphs after week 1.

## 3. Vendor prices (each checked 2026-12-05 on the vendor's own page)

### Hetzner Cloud (chosen, D-032): https://www.hetzner.com/cloud/cost-optimized/ · https://docs.hetzner.com/cloud/servers/overview/
- Cost-Optimized shared vCPU, EU, ex VAT, 20 TB traffic included: **CX23** 2 vCPU/4 GB/40 GB €5.99 · **CX33** 4 vCPU/8 GB/80 GB **€8.99** · CX43 8 vCPU/16 GB €16.49 · Arm **CAX21** 4 vCPU/8 GB €10.99. Listed for NBG1 and HEL1.
- ⚠️ On 2026-12-05 the plan pages showed "currently unavailable" on the EU cards, while the main page listed them as available. Check in the console when ordering.
- Regular Performance (newer hardware) costs more: CPX32 4 vCPU/8 GB €35.99 (NBG1), €30.49 (HEL1). https://www.hetzner.com/cloud/regular-performance/
- Backups: daily, 7 kept, priced per server ("starting at €1.098" = 20% of the smallest plan) · Snapshots €0.0143/GB-month · Primary IPv4 €0.50/month (IPv6 free) · Firewalls free · Load balancer LB11 €7.49/month
- Object Storage €6.49/month incl. 1 TB storage + 1 TB egress (https://www.hetzner.com/storage/object-storage/) · Storage Box BX11 1 TB €3.20/month (https://www.hetzner.com/storage/storage-box/)
- Locations: Falkenstein, Nuremberg (Germany), Helsinki (Finland), Ashburn, Hillsboro (US), Singapore. **No UK location.**

### Coolify: https://coolify.io/pricing · https://coolify.io/docs/get-started/installation
- Self-hosted: **free forever**, all features; licence Apache-2.0 (GitHub repo coollabsio/coolify, checked 2026-12-05; latest release v4.7.10, 2026-11-28). Coolify Cloud: $5/month for 2 servers.
- Needs 2 CPU, 2 GB RAM, 10 GB disk; Ubuntu LTS (22.04/24.04).
- Scheduled Postgres backups to S3-compatible storage (https://coolify.io/docs/databases/backups). Notifications by email, Discord, Telegram, Slack and others for: deploy status, container status changes, disk usage, server unreachable, server patching (https://coolify.io/docs/core/notifications/events). **No CPU/RAM alerts**: we add an external uptime check.

### Railway (replaced by Hetzner, D-032; kept for comparison): https://railway.com/pricing · https://docs.railway.com/reference/pricing/plans
- Free $0 (services sleep after 5–10 min without outbound traffic) · **Hobby $5/mo incl. $5 usage** · Pro $20/mo incl. $20 usage
- Usage: RAM **$10/GB-month**, CPU **$20/vCPU-month**, egress $0.05/GB, volumes $0.15/GB-month
- Hobby: up to 48 vCPU / 48 GB per service, 2 custom domains, card required (post-paid)
- Trial: $5 one-off credit for 30 days, no card

### Render (not chosen): https://render.com/pricing · https://render.com/docs/free
- Hobby workspace $0 + compute; Pro workspace $25/mo + compute
- Instances: Free (512 MB, spins down after 15 min idle, ≈ 1 min wake) · **$7/mo** 512 MB · $25/mo 1 CPU 2 GB
- Key Value (Redis): Free 25 MB (data lost on restart) · $10/mo 256 MB
- Medusa needs server $7 + worker $7 + Redis $10 = **$24/mo** fixed, vs ≈ $12 usage on Railway. Railway wins at our size.

### Supabase: https://supabase.com/pricing · https://supabase.com/docs/guides/platform/backups
- Free $0: 500 MB database, 1 GB files, 5 GB egress, 2 active projects. *"Free projects are paused after 1 week of inactivity."* Daily backups: *"Not included"*
- **Pro from $25/mo**: 8 GB disk, 100 GB files, 250 GB egress, $10 compute credit (one Micro). *"Projects on paid plans aren't paused for inactivity."* **Daily backups kept 7 days**, automatic.
- Compute: Micro $10, Small $15, Medium $60
- Point-in-time recovery add-on: $100/mo per 7 days (not needed at launch)

### Vercel: https://vercel.com/pricing · https://vercel.com/legal/terms
- Hobby $0. Terms §4: *"You shall only use the Services under a Hobby plan for your personal or non-commercial use."* A shop and its waitlist are commercial.
- **Pro $20/mo** per developer seat, $20 usage credit included, 1 TB transfer then $0.15/GB, unlimited projects
- Staging: Preview deployments on every plan; a named "custom environment" is Pro only (1 included)

### Upstash Redis (not chosen): https://upstash.com/pricing/redis
- Free: 500K commands/month, 250 MB · Pay as you go $0.20 per 100K commands · Fixed from $10/mo
- Medusa's job queue polls Redis constantly, so 500K/month would run out in days. Not chosen.

### Cloudflare: https://www.cloudflare.com/plans/network-cdn.md · https://www.cloudflare.com/products/registrar/
- Free plan $0: DNS, CDN, Universal SSL, DDoS protection
- Registrar: sells domains at cost, "starting at $7.85". `.co.uk` support not confirmed on that page: check at purchase.

### Cloudflare R2: https://developers.cloudflare.com/r2/pricing/
- Free each month: 10 GB storage, 1M Class A, 10M Class B operations. Then $0.015/GB-month. **Egress free.**

### Resend: https://resend.com/pricing
- Free: 3,000 emails/month, **100/day**, 3 domains · Pro $20/mo for 50,000

### Also checked (cheaper Next.js hosts)
- Cloudflare Workers: Free 100K requests/day; Paid $5/mo min. https://developers.cloudflare.com/workers/platform/pricing/
- Netlify: Free plan is labelled "Individual"; Pro $20/mo. https://www.netlify.com/pricing/ (commercial use on Free not stated)

## 4. Choices behind the numbers
- **Hetzner location: Nuremberg (NBG1), Germany.** Hetzner has no UK site (only Germany, Finland, US, Singapore). Nuremberg/Falkenstein are the closest to the UK and next to Frankfurt. CX plans list NBG1 and HEL1; pick NBG1. If CX33 shows "unavailable", take **CAX21** (Arm, 4 vCPU, 8 GB, €10.99): Medusa, Postgres and Redis images all run on Arm.
- **Supabase moves to Central EU (Frankfurt)**, not London. Medusa makes many database queries per page; Frankfurt ↔ Nuremberg is a few milliseconds, London ↔ Nuremberg is roughly 15–20 ms **per query**. The staging project is free, so recreate it if it was made in London.
- **Vercel functions move to Frankfurt (`fra1`)** for the same reason: they call the Medusa API in Nuremberg. UK shoppers still get pages from Vercel's London edge cache.
- **Keep Supabase for the database (vs Postgres on Hetzner).** Postgres on our server saves ≈ £14/month (Supabase $25 vs ≈ €6.49 Hetzner Object Storage for dump files). Against that: we'd own restores, version upgrades, disk-full alerts and security patches, and the app and its data would share **one** machine. The database is the asset (D-014, the data-company goal), and Supabase gives tested daily backups, one-click restore and support. Revisit when the bill matters more than the risk, or at Option H3.
- **Keep Vercel for the storefront (vs Coolify on Hetzner).** Hetzner isn't clearly better here. Vercel gives a London edge CDN for UK shoppers (Hetzner is in Germany, no CDN), a preview site for every PR with zero upkeep, and the shop's pages stay up for browsing and SEO even if our server is down. Moving it saves ≈ £15/month (Option H1), and Coolify can host Next.js with Cloudflare in front, but it adds build load and upkeep to the one box.
- **Coolify self-hosted, not plain Docker Compose.** A Compose file + Caddy + SSH deploys from GitHub Actions has fewer moving parts. But the owner would have no dashboard, no one-click rollback, no notifications and no automatic certificates without extra scripts. Coolify gives all of that for free and needs no code changes. It installs on the same server (needs 2 CPU, 2 GB RAM).
- **Redis in Coolify on the same server**: private Docker network, no per-command billing (Upstash's free 500K commands/month would run out in days).
- **One Vercel Pro seat hosts both Next.js projects.**
- **Supabase connection:** use the **session pooler** string (IPv4). Hetzner has IPv6, but the pooler is the documented Medusa-friendly path.

## 4b. UK GDPR: where the data lives
- Hetzner (Germany), Supabase Frankfurt and Vercel `fra1` are all in the EEA. UK law treats all EEA countries as **adequate**, so sending personal data there needs no extra safeguards or transfer risk assessment ([ICO adequacy scope](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/international-transfers/adequacy-regulations/is-the-restricted-transfer-covered-by-adequacy-regulations/), [ICO FAQs](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/international-transfers/quick-reference-faqs/), checked 2026-12-05). The EU renewed its UK adequacy decision on 19 Dec 2025, to 27 Dec 2031 ([ICO](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/international-transfers/receiving-personal-information-from-the-eea/)).
- **Hetzner DPA:** accept it in the account at https://accounts.hetzner.com/account/dpa (tick-box, no signature; sample: https://www.hetzner.com/AV/DPA_en.pdf). Data in FSN1/NBG1/HEL1 stays in the EU ([Hetzner data protection](https://docs.hetzner.com/general/company-and-policy/data-protection-at-hetzner/), last changed 2026-07-20).
- Privacy notice (content agent): add **Hetzner Online GmbH** as a processor (hosting, Germany) and drop Railway.

## 5. What breaks first as traffic grows (in order)
| # | Limit | When it bites | Fix and cost |
|---|---|---|---|
| 1 | **Resend Free: 100 emails/day** | ≈ 30 orders/day (confirmation + dispatch + dice result ≈ 3 emails per order) | Resend Pro $20/mo. Never send marketing blasts through Resend: those go through Klaviyo |
| 2 | **Supabase Micro compute** (1 GB RAM, shared connections) | Ad bursts: many shoppers at once plus the worker. Symptoms: slow admin, "too many connections" | Small compute, +$5/mo net. Keep Medusa's pool small; always use the pooler |
| 3 | **The one Hetzner server** (CPU during builds + traffic) | A deploy during an ad burst, or sustained traffic. Symptoms: slow API, Coolify graphs at 100% CPU | First move staging off it (or stop it). Then rescale to CX43 (8 vCPU, 16 GB, €16.49) in the Hetzner console: ≈ 2 min downtime. Later, build images in GitHub Actions instead of on the server |
| 4 | **Single server = single point of failure** | Hardware fault or a bad update: checkout is down until restored (pages on Vercel stay up) | Restore from Hetzner backup (≈ 15 min). Beyond ≈ £5k/month revenue: a second server + Hetzner load balancer (LB11 €7.49) |
| 5 | Vercel Pro usage credit ($20) | Heavy image optimisation or bot traffic | Serve product images from R2 behind Cloudflare; turn on Vercel's bot protection |
| 6 | Supabase 8 GB disk / 250 GB egress | Far off for one store | Extra disk $0.125/GB |

## 5b. Local development tools (owner's Mac)
OrbStack's **Pro trial started 2026-12-05** and drops to **Free (personal, non-commercial use only)** on about **2027-01-04**.

| Option | Price | Licence for Quiet Space Ltd | Source (checked 2026-12-05) |
|---|---|---|---|
| OrbStack Pro | **$8/user/month** or $96/year (≈ £6.18/month) | Needed: *"Freelance, business, and commercial users of OrbStack must purchase a license for each user."* Free is *"Personal, non-commercial use"* | https://orbstack.dev/pricing · https://docs.orbstack.dev/licensing |
| Docker Desktop | $0 for us today | Free for *"Small businesses (fewer than 250 employees AND less than $10 million in annual revenue)"*. Paid Pro is $9/user/month (annual) | https://docs.docker.com/subscription/desktop-license/ · https://www.docker.com/pricing/ |
| **Colima** (recommended) | **$0** | **MIT licence**: no business limits, ever. Supports Apple Silicon; Homebrew install; gives a normal `docker` runtime | https://github.com/abiosoft/colima |

**Recommendation: switch to Colima before the trial ends.** It's free with no licence conditions to track as the company grows. It runs the same `docker` and `docker compose` commands the backend uses, and once set to start at login there's nothing to manage. Docker Desktop is also free for us today; it's heavier and its free terms end if we ever pass 250 staff or $10M revenue. Keep OrbStack only if you prefer it enough to pay ≈ £74/year. Switching takes ≈ 15 min (`OWNER-SETUP.md` step 1).

## 6. Later: sales channels (D-028), checked 2026-12-05
No monthly subscription on any of these. They cost **per sale** (TikTok) or **per ad** (both). Accounts need the registered company and its bank account first (`OWNER-SETUP.md` steps 9–12).

### Meta (Facebook and Instagram Shop)
| Item | Finding | Source |
|---|---|---|
| Checkout | **On our own website.** Meta's docs: *"Your shop will use your website's checkout for all purchases."* Checkout inside Facebook/Instagram is only offered in some regions; no page says it's available in the UK | https://developers.facebook.com/documentation/ads-commerce/commerce-platform/concepts/user-experience.md |
| Selling fee | **None expected**, because payment happens on our site (Stripe/PayPal fees apply as normal). ⚠️ Meta's selling-fees help page (https://www.facebook.com/business/help/2347002662267537) wouldn't load for an automated read: confirm in Commerce Manager at sign-up | as left |
| Business portfolio, Commerce Manager, Events Manager | No fee found on any Meta page. You pay only for ads you choose to run | https://www.facebook.com/business/shops |
| Set-up needs | Admin of both the Business portfolio and the Facebook Page; Page address in a region where Shops exist; catalogue of products; shipping options and a return policy; a checkout URL Meta validates | https://developers.facebook.com/documentation/ads-commerce/commerce-platform/platforms/onboarding/page-elibility.md |
| Conversions API | Needs the **Pixel ID** and an **access token** generated in Events Manager (pixel → Settings → Conversions API), or a system-user token. A `test_event_code` from Test Events is for testing only and must not be sent from production | https://developers.facebook.com/docs/marketing-api/conversions-api/get-started · https://developers.facebook.com/docs/marketing-api/conversions-api/using-the-api |
| Test shops | Meta's test commerce accounts are **US only**; we test with the real shop in review | https://developers.facebook.com/documentation/ads-commerce/commerce-platform/get-started.md |

### TikTok Shop UK
> ⚠️ **TikTok's own UK seller pages couldn't be read on 2026-12-05.** seller-uk.tiktok.com and the Seller Academy load their content in the browser only, so no official figure could be checked. The figures below are from **third-party guides** and must be confirmed in Seller Center at sign-up (step 12 says to screenshot the fee page).

| Item | What guides report (2026) | Source |
|---|---|---|
| Referral (commission) fee | **9%** of the sale for most UK categories (said to have risen from 5% in Sept 2024). Some guides list 6–9% by category, home at 8%. **No source confirms the rate for silk bedding.** | https://socialtale.co/blog/tiktok-shop-fees · https://blog.launchese.com/tiktok-shop-uk-seller-fees-2026-2/ · https://feefact.com/tiktok-shop-referral-fee/ |
| What the fee is charged on | Conflicting: item price only, **or** item price plus buyer-paid shipping | same |
| Payment processing | Conflicting: ≈ 1%, or none listed separately | https://myecomsuite.com/tiktok-shop-seller-fees-explained |
| Monthly fee | None reported | same |
| Who can sell | UK Ltd company (Corporate seller) or UK sole trader | https://www.z.media/insights/tiktok-shop-seller-requirements-uk-2026 |
| Documents | Companies House number, name matching the register exactly, director ID, proof of a UK business address | https://www.z.media/insights/tiktok-shop-seller-registration-uk |
| Bank | UK business bank account in the company's name; payouts to UK accounts only | https://www.z.media/insights/tiktok-shop-seller-requirements-uk-2026 |
| Stock | Must ship from UK-based stock (own address, 3PL, or Fulfilled by TikTok) | https://www.z.media/insights/how-to-sell-on-tiktok-shop-uk |
| Followers | Not needed to open a shop (1,000 is reported for LIVE selling) | https://www.z.media/insights/tiktok-shop-for-beginners-uk |
| TikTok Business Center | Central place for ad accounts, shops, pixels and catalogues; up to 30 per user. The official page doesn't state a price (no fee reported anywhere) | https://ads.tiktok.com/help/article/tiktok-business-center (updated June 2026) |

**Margin check (planning figure, to re-verify):** a £59 Silk Sleep Set at 9% = **£5.31** to TikTok per order, before any affiliate-creator commission we choose to offer.

## 7. Re-check
Re-verify every line on **2027-06-05** or before any upgrade. Log real monthly bills in the weekly review.
