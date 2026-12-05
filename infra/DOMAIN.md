# Domain, DNS, SSL and email checklist

> ⛔ **BLOCKED until the owner picks the brand name** (FOUNDATION F2-01, needed by mid week 2).
> Nothing here can start before then. `<domain>` below means the final domain, e.g. `brand.co.uk`.
> Time: about 2 × 45-minute sittings once the name is chosen.

## Sitting 1 · Buy and point the domain (45 min)
- [ ] Check the name is free as a `.co.uk` and `.com`, and as handles on Instagram and TikTok (F2-01).
- [ ] 💷 Buy the domain. First choice: **Cloudflare Registrar** (at-cost, "starting at $7.85", checked 2026-12-05, https://www.cloudflare.com/products/registrar/). If Cloudflare doesn't offer `.co.uk`, buy it elsewhere and change its nameservers to Cloudflare.
- [ ] Turn on registrar lock and auto-renew.
- [ ] **Waitlist first:** Vercel → `waitlist` → Settings → Domains → add `<domain>` and `www.<domain>`. Copy the DNS records Vercel shows into Cloudflare → DNS.
  - Set those records to **DNS only (grey cloud)**. Vercel does its own CDN and SSL.
  - Redirect `www` → apex (Vercel's domain settings).
- [ ] Wait for Vercel to show "Valid configuration" and a certificate (minutes to an hour).
- [ ] Set `SITE_URL=https://<domain>` in the waitlist's Production variables and redeploy.

## Sitting 2 · Email authentication (45 min)
Sending mail from a subdomain keeps the main domain's reputation safe.
- [ ] **Resend:** Domains → Add `send.<domain>`, region EU (Ireland). Copy its **SPF (TXT + MX)** and **DKIM** records into Cloudflare (DNS only). Click Verify.
- [ ] **DMARC:** add TXT `_dmarc.<domain>` = `v=DMARC1; p=none; rua=mailto:dmarc@<domain>; fo=1`. After 2–4 weeks of clean reports, change `p=none` → `p=quarantine`.
- [ ] **Receiving mail:** Cloudflare → Email → **Email Routing** (free) → forward `hello@`, `orders@` and `dmarc@` to your inbox. This adds its own MX and root SPF records; let it. Only ever have **one** SPF record on the root domain.
- [ ] **Klaviyo** (later, when email flows are set up): add its branded sending domain records the same way.
- [ ] Test: send yourself an email from Resend and check "SPF pass, DKIM pass, DMARC pass" in the message headers.

## At store launch (30 min)
- [ ] Move the apex to the **storefront** Vercel project (remove it from `waitlist`; keep the waitlist on `waitlist.<domain>` if still needed).
- [ ] Railway → `medusa-server` → Networking → Custom domain **`api.<domain>`** → add the CNAME in Cloudflare, **DNS only**.
- [ ] Update `MEDUSA_BACKEND_URL`, `STORE_CORS`, `ADMIN_CORS`, `AUTH_CORS` (Railway) and `SITE_URL`, `NEXT_PUBLIC_MEDUSA_BACKEND_URL` (Vercel). See `infra/ENV.md`.
- [ ] **Stripe:** Settings → Payment method domains → add `<domain>` (Apple Pay and Google Pay need it). Add the webhook endpoint for the live site.
- [ ] **PayPal:** set return URLs to `<domain>`.
- [ ] **Google Search Console:** verify with a DNS TXT record; submit `/sitemap.xml`.
- [ ] Optional: CAA records allowing only the certificate authorities Vercel and Railway use.

## Rules
- Keep Cloudflare's proxy **off** (grey cloud) for records pointing at Vercel or Railway, unless we deliberately move CDN to Cloudflare later.
- Every new store = new domain, same checklist. Copy this file into the store's folder and tick it there.
