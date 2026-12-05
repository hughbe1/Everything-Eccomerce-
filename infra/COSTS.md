# Hosting costs (checked 2026-12-05)

> Target: **≤ £40/month at launch** (D-016; revisit trigger is > £60/month).
> Exchange rate used: **$1 = £0.772** (ECB reference rate 2026-12-04, via api.frankfurter.dev). Vendors bill in USD; your bank adds its own FX fee.
> Prices change. Anything here older than 6 months: re-verify before paying.

## 1. Verdict
| Setup | $/month | £/month | Within £40? |
|---|---|---|---|
| **Waitlist phase (weeks 1–3)**: Vercel Pro + Supabase Free | $20 | **≈ £15** | ✅ |
| **Launch, as planned** (Vercel Pro, Supabase Pro, Railway production, no always-on staging backend) | ≈ $57 | **≈ £44** | ❌ by ≈ £4 |
| Launch as planned **plus** an always-on Railway staging backend | ≈ $63 | ≈ £49 | ❌ by ≈ £9 |
| Option B: both Next.js apps on Railway instead of Vercel | ≈ $48 | ≈ £37 | ✅ |
| Option A: Supabase Free + our own nightly backup | ≈ $32 | ≈ £25 | ✅ (weaker backups) |

**Why it's over:** two things are non-negotiable and paid. Vercel's free plan bans commercial use (Terms §4, quoted below), so both Next.js sites need Pro ($20). "Backups on" needs Supabase Pro ($25); the free plan has no backups.

**Owner decision needed (plain English):** see the question in `handover/notes/infra.md` §"Ask the owner". The recommendation there is: **launch as planned at ≈ £44/month without an always-on staging backend**. It's under the £60 revisit trigger and costs no build time. If £40 is a hard cap, choose Option B.

## 2. Line by line (launch, as planned)
| Item | Plan | $/mo | How it's worked out |
|---|---|---|---|
| Vercel | Pro, 1 seat, hosts **both** storefront and waitlist | 20 | Flat fee includes $20 of usage credit |
| Supabase production | Pro org, Micro compute | 25 | $10 compute credit covers one Micro instance |
| Supabase staging | Separate **Free** org, 1 project | 0 | Pauses after 1 week idle; no backups (fine for staging) |
| Railway production | Hobby | ≈ 12 | Estimate: server ≈ 0.5 GB RAM ($5) + worker ≈ 0.4 GB ($4) + Redis ≈ 0.05 GB ($0.50) + ≈ 0.1 vCPU average ($2) + egress. $5 fee counts towards usage |
| Railway staging (optional) | same project, `staging` environment, server in "shared" mode, no worker | ≈ 0–6 | ≈ 0.5 GB RAM + Redis. Set to sleep when idle; may still wake on Redis traffic |
| Cloudflare | Free plan: DNS, SSL, CDN | 0 | |
| Cloudflare R2 (product images, if used) | Free tier | 0 | 10 GB and 1M/10M operations free |
| Resend (order emails) | Free | 0 | 3,000/month, **100/day** |
| Upstash | not used | 0 | Railway Redis instead (see §4) |
| **Total** | | **≈ 57** (≈ 63 with staging) | ≈ £44 (≈ £49) |

RAM and CPU figures for Medusa are **estimates** for a small store, not measurements. Check the real numbers in Railway's usage page after week 1 and update this table.

## 3. Vendor prices (each checked 2026-12-05 on the vendor's own page)

### Railway: https://railway.com/pricing · https://docs.railway.com/reference/pricing/plans
- Free $0 (services sleep after 5–10 min without outbound traffic) · **Hobby $5/mo incl. $5 usage** · Pro $20/mo incl. $20 usage
- Usage: RAM **$10/GB-month**, CPU **$20/vCPU-month**, egress $0.05/GB, volumes $0.15/GB-month
- Hobby: up to 48 vCPU / 48 GB per service, 2 custom domains, card required (post-paid)
- Trial: $5 one-off credit for 30 days, no card

### Render (alternative to Railway, not chosen): https://render.com/pricing · https://render.com/docs/free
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

### Upstash Redis (alternative to Railway Redis): https://upstash.com/pricing/redis
- Free: 500K commands/month, 250 MB · Pay as you go $0.20 per 100K commands · Fixed from $10/mo
- Medusa's job queue polls Redis constantly, so 500K/month would run out in days. Not chosen.

### Cloudflare: https://www.cloudflare.com/plans/network-cdn.md · https://www.cloudflare.com/products/registrar/
- Free plan $0: DNS, CDN, Universal SSL, DDoS protection
- Registrar: sells domains at cost, "starting at $7.85". `.co.uk` support not confirmed on that page: check at purchase.

### Cloudflare R2: https://developers.cloudflare.com/r2/pricing/
- Free each month: 10 GB storage, 1M Class A, 10M Class B operations. Then $0.015/GB-month. **Egress free.**

### Resend: https://resend.com/pricing
- Free: 3,000 emails/month, **100/day**, 3 domains · Pro $20/mo for 50,000

### Also checked (for Option B or a cheaper Next.js host)
- Cloudflare Workers: Free 100K requests/day; Paid $5/mo min. https://developers.cloudflare.com/workers/platform/pricing/
- Netlify: Free plan is labelled "Individual"; Pro $20/mo. https://www.netlify.com/pricing/ (commercial use on Free not stated)

## 4. Choices behind the numbers
- **Redis on Railway, not Upstash:** private network to the Medusa server, billed by RAM (tiny), and no per-command cap.
- **Staging Supabase in a separate free organisation:** a project inside the Pro org would be billed for compute.
- **One Vercel Pro seat hosts both Next.js projects.** Only the owner needs a seat; agents deploy through GitHub.
- **Supabase connection:** use the **session pooler** connection string (IPv4). The direct connection is IPv6-only unless you pay for the IPv4 add-on.

## 5. What breaks first as traffic grows (in order)
| # | Limit | When it bites | Fix and cost |
|---|---|---|---|
| 1 | **Resend Free: 100 emails/day** | ≈ 30 orders/day (confirmation + dispatch + dice result ≈ 3 emails per order) | Resend Pro $20/mo. Never send waitlist or marketing blasts through Resend: those go through Klaviyo |
| 2 | **Supabase Micro compute** (1 GB RAM, shared connections) | Ad bursts: many shoppers at once plus the worker. Symptoms: slow admin, "too many connections" | Small compute, +$5/mo net. Keep Medusa's pool small; always use the pooler |
| 3 | **Railway server RAM/CPU** (one replica) | Sustained traffic spikes; bill rises linearly | Set a Railway usage limit + alert (OWNER-SETUP step 3). Add a second replica only when CPU stays > 70% |
| 4 | Vercel Pro usage credit ($20) | Heavy image optimisation or bot traffic | Serve product images from R2 behind Cloudflare; turn on Vercel's bot protection |
| 5 | Supabase 8 GB disk / 250 GB egress | Far off for one store; the analytics tables grow first | Extra disk $0.125/GB |
| 6 | Cloudflare R2 10 GB | Hundreds of high-res product photos and videos | $0.015/GB-month |

## 6. Re-check
Re-verify every line on **2027-06-05** or before any upgrade. Log real monthly bills in the weekly review.
