# Owner setup: accounts and keys

> For: you, on your Apple Silicon Mac (Homebrew, `gh` signed in). Hosting plan: Vercel + Supabase + **Hetzner** (D-032), see `infra/HETZNER.md`.
> **One step per sitting. Each step ≤ 45 minutes. Tick the boxes as you go; stopping halfway is fine.**
> This is FOUNDATION task **F1-06** plus the Stripe test setup for the storefront.

## The three rules
1. **Keys go into the provider's dashboard only** (Vercel, Coolify, Supabase). Never into chat, email, Slack, notes or git.
2. **Save every password in Apple Passwords** (built into macOS). Turn on two-factor login everywhere it's offered.
3. **Nothing in these steps costs money** unless the step says 💷. Stop at a 💷 and decide first.

Sign in with **GitHub** wherever it's offered: one fewer password, and it links your repo for you.

---

## Step 1 · Check your Mac and swap OrbStack for Colima (20 min)
OrbStack's free plan is personal-use only, and your Pro trial ends about **4 Jan 2027**. Colima does the same job, free for business use (MIT licence). Why: `infra/COSTS.md` §5b.
- [ ] Quit OrbStack (menu bar icon → Quit). Then in Terminal:
  ```sh
  brew install colima docker docker-compose
  brew services start colima      # starts now and at every login
  ```
- [ ] Make `docker compose` (with a space) work as well as `docker-compose`:
  ```sh
  python3 -c 'import json,os;p=os.path.expanduser("~/.docker/config.json");c=json.load(open(p)) if os.path.exists(p) else {};d=c.setdefault("cliPluginsExtraDirs",[]);x="/opt/homebrew/lib/docker/cli-plugins";x in d or d.append(x);os.makedirs(os.path.dirname(p),exist_ok=True);json.dump(c,open(p,"w"),indent=2)'
  ```
  If it still says "unknown command: compose", use `bash infra/scripts/compose.sh …` from the repo instead: it picks whichever one works.
- [ ] Check everything, one line at a time:
  ```sh
  gh auth status            # "Logged in to github.com"
  node -v                   # v22.22 or newer (v24 is fine)
  docker version            # a Client and a Server section
  docker compose version    # or: docker-compose version
  ```
- [ ] If `node -v` is older than v22.22: `brew install node@22`, then open a new Terminal window.
- [ ] Once the backend runs on Colima, uninstall OrbStack (drag it to the Bin) so it doesn't nag after the trial.

## Step 2 · Supabase: database (30 min)
- [ ] Go to https://supabase.com → **Start your project** → **Continue with GitHub**.
- [ ] Turn on two-factor: avatar → **Account preferences** → **Security** → Multi-factor auth.
- [ ] Create organisation **"Quiet Space – staging"**, plan **Free**.
- [ ] New project: name **`sleep-staging`**, region **Central EU (Frankfurt)** (next to our Hetzner server; London would add delay to every query). Already made it in London? Delete it and recreate it; it's empty.
  - Database password: click **Generate a password**, then save it in Apple Passwords as "Supabase sleep-staging DB". Don't paste it anywhere else.
- [ ] Wait for the project to go green (2–3 min). Then **Project Settings → Database → SSL Configuration → Enforce SSL** on.
- [ ] Stop here. The **production** project is made in launch week (step 7), because it needs 💷 Pro.

## Step 3 · Hetzner: account and SSH key (25 min)
- [ ] Go to https://accounts.hetzner.com/signUp. Sign up as a **business** (Quiet Space Ltd; use your own name until the company exists). Hetzner may ask for ID or a small card/PayPal check.
- [ ] Turn on two-factor: **Account → Security**.
- [ ] Accept the **data processing agreement**: https://accounts.hetzner.com/account/dpa (tick-box). Needed for UK GDPR.
- [ ] Make an SSH key on your Mac if you don't have one (press Enter at each question, then set a passphrase and save it in Apple Passwords):
  ```sh
  ls ~/.ssh/id_ed25519.pub || ssh-keygen -t ed25519 -C "quiet-space-hetzner"
  pbcopy < ~/.ssh/id_ed25519.pub     # copies the PUBLIC key; safe to paste
  ```
- [ ] https://console.hetzner.cloud → **New project** "sleep" → **Security → SSH keys → Add** → paste. (The public key is fine to paste; the private one never leaves your Mac.)
- [ ] Stop. The server is created in launch week (step 8), so it isn't billed before then.

## Step 4 · Vercel: storefront and waitlist hosting (35 min)
- [ ] Go to https://vercel.com/signup → **Continue with GitHub**.
- [ ] Turn on two-factor: **Account Settings → Authentication**.
- [ ] 💷 **Decision first:** Vercel's free plan doesn't allow shops (commercial use). Both sites need **Pro, $20/month** (one seat covers both). See the question in `handover/notes/infra.md`. You can do the rest of this step on the free trial and upgrade before anything goes public.
- [ ] **Add New → Project →** import `Everything-Eccomerce-`. Set:
  - Project name: **`storefront`**
  - Root Directory: **`store/storefront`** (click Edit)
  - Framework: Next.js (detected)
  - Don't add environment variables yet (step 6 does it).
  - Click **Deploy**. It's fine if it fails because the code isn't merged yet.
- [ ] In the project: **Settings → Git → Production Branch** = `claude/affectionate-sagan-4fbj8v` (until the team switches to `main`).
- [ ] **Settings → Functions → Function Region** = **Frankfurt (fra1)** (next to the backend). **Settings → Build and Deployment → Node.js Version** = **22.x**.
- [ ] Repeat for the waitlist: project **`waitlist`**, Root Directory **`store/waitlist`**, same three settings.

## Step 5 · Cloudflare: account only (10 min)
- [ ] Go to https://dash.cloudflare.com/sign-up. Use the email you'll keep for the business.
- [ ] Turn on two-factor: **My Profile → Authentication**.
- [ ] Stop. Domain, DNS and email records wait for the brand name: see `infra/DOMAIN.md`.

## Step 6 · Stripe test mode for the storefront (35 min)
You don't need the company registered to use **test mode**. No real money moves.
- [ ] Go to https://dashboard.stripe.com/register and create an account (you'll attach Quiet Space Ltd later in F2-02).
- [ ] Make sure the **Test mode** switch (top right) is **on**.
- [ ] **Developers → API keys → Secret key → Reveal test key.** Copy it. It starts `sk_test_`.
- [ ] Without pasting it anywhere else, go to **Vercel → `storefront` → Settings → Environment Variables** and add:

  | Name | Value | Environments to tick |
  |---|---|---|
  | `STRIPE_SECRET_KEY` | paste the `sk_test_…` key, tick **Sensitive** | Production, Preview |
  | `STRIPE_SECRET_KEY` (second entry) | the same `sk_test_…` key, **not** Sensitive (Vercel won't let Sensitive values reach your Mac) | Development only |
  | `NEXT_PUBLIC_STORE_ID` | `sleep` | all three |
  | `NEXT_PUBLIC_BRAND_NAME` | `Evenfall` | all three |
  | `SITE_URL` | your `https://storefront-….vercel.app` URL (from the project page) | **Production only** |

  Leave **`MOCK_PAYMENT_SIGNING_KEY`** out of Vercel. It's for your Mac only.
- [ ] Copy nothing. Close the Stripe tab.
- [ ] Optional, to test Stripe on your Mac: in Terminal, from the repo folder:
  ```sh
  cd store/storefront
  npx vercel@latest link          # pick the "storefront" project
  npx vercel@latest env pull .env.local --environment=development
  echo "MOCK_PAYMENT_SIGNING_KEY=$(openssl rand -hex 32)" >> .env.local
  npm install && npm run dev
  ```
  `.env.local` is ignored by git, so it never gets committed. Pay at http://localhost:3000 with card `4242 4242 4242 4242`, any future date, any CVC.
- [ ] **Redeploy** the storefront in Vercel (Deployments → ⋯ → Redeploy) so it picks up the key.

## Step 7 · 💷 Launch week: production database (20 min)
Only when you're ready to pay for backups ($25/month).
- [ ] In Supabase, create organisation **"Quiet Space"**, plan **Pro**.
- [ ] New project **`sleep-production`**, region **Central EU (Frankfurt)**, generated password saved in Apple Passwords.
- [ ] Enforce SSL (as in step 2).
- [ ] Next day: **Database → Backups** shows a daily backup. That's "backups on".

## Step 8 · 💷 Launch week: Hetzner server + Coolify (45 min, once the backend PR is merged)
≈ £9.40/month. Details and the "why": `infra/HETZNER.md`.
- [ ] Find your home IP: https://ifconfig.me (you'll need it once).
- [ ] Hetzner Console → project "sleep" → **Firewalls → Create firewall** "web":
  - Inbound: TCP **22** (any), TCP **80** (any), TCP **443** (any), ICMP (any), TCP **8000** from **your home IP only**.
- [ ] **Servers → Add server**:
  - Location **Nuremberg**, image **Ubuntu 24.04**, type **Shared vCPU → Cost-Optimized → CX33** (if unavailable: **CAX21**, Arm).
  - Networking: IPv4 **on**, IPv6 on. SSH key: yours. Firewall: "web". **Backups: on**.
  - **Cloud config:** paste the whole of `infra/hetzner/cloud-init.yaml` from the repo.
  - Name `sleep-1` → **Create & buy now**.
- [ ] Wait ≈ 10 minutes (updates + Coolify install). Then open `http://<server IP>:8000` and **create the Coolify admin account straight away** (the first visitor becomes admin, which is why port 8000 is limited to your IP). Save the password in Apple Passwords and turn on two-factor in Coolify (Profile).
- [ ] Coolify → **Settings**: Auto update **on**. **Notifications → Email** (or Telegram): turn on deploy failed, container status, disk usage, server unreachable.
- [ ] Coolify → **Sources → GitHub App** → create it for this repo only.
- [ ] Create the resources in `infra/HETZNER.md` §3 (medusa-server, medusa-worker, redis, then staging). Variables from `infra/ENV.md` §3: paste `DATABASE_URL` straight from Supabase → **Connect → Session pooler**; for `JWT_SECRET` and `COOKIE_SECRET` run `openssl rand -hex 32` on your Mac and paste the result straight into Coolify.
- [ ] Once the domain exists (`infra/DOMAIN.md`): give Coolify its own address (`coolify.<domain>`, Settings → Instance domain), then **delete the port 8000 rule** from the Hetzner firewall.
- [ ] GitHub → repo **Settings → Secrets and variables → Actions → Variables → New**: `UPTIME_URLS` = `https://<api address>/health`. GitHub now emails you if the backend stops answering.

---

# Later: sales channels (D-028)
> ⛔ **Not yet.** Do these **with the coordinator**, after (1) the brand name and domain exist, (2) Quiet Space Ltd is registered and (3) the business bank account is open. All three platforms check that your company name, address and bank details match exactly ("Ltd" vs "Limited" counts).
> Fees and requirements: `infra/COSTS.md` §6. Variable names: `infra/ENV.md` §3b.

## Step 9 · Meta: Business portfolio and Commerce Manager (45 min)
- [ ] https://business.facebook.com → **Create a business portfolio** named "Quiet Space Ltd". Use your business email. Turn on two-factor for everyone in the portfolio (**Settings → Security centre**).
- [ ] Add the store's Facebook Page and Instagram professional account to the portfolio.
- [ ] **Settings → Brand safety → Domains** → add `<domain>` → verify with the DNS TXT record in Cloudflare.
- [ ] **Events Manager → Connect data → Web** → create a **pixel** for `<domain>` (newer screens call it a "dataset"). Paste its ID into Vercel (`NEXT_PUBLIC_META_PIXEL_ID`) and Coolify (`META_PIXEL_ID`).
- [ ] In the pixel: **Settings → Conversions API → Generate access token** (only people with developer access in the portfolio see this button). Paste it **straight into Coolify** (medusa-server and medusa-worker) as `META_CAPI_ACCESS_TOKEN`. Then **Test events** → copy the test code into Coolify **staging only** as `META_TEST_EVENT_CODE`.
- [ ] Stop here; step 10 needs the product feed from the build.

## Step 10 · Meta: Shop and catalogue (35 min)
- [ ] https://business.facebook.com/commerce → **Create a shop** → checkout method **on your website** → pick the Page and Instagram account.
- [ ] Catalogue → **Data sources → Data feed → Scheduled feed** → the product-feed URL the coordinator gives you (from Medusa), daily.
- [ ] Wait for review (Meta says it can take days). Fix anything it flags with the coordinator.

## Step 11 · TikTok: Business Center and pixel (30 min)
- [ ] https://business.tiktok.com → create a **Business Center** for Quiet Space Ltd (needs a TikTok for Business login). Turn on two-factor.
- [ ] Add the brand's TikTok account and create an **ad account** inside it (don't add a card or spend until a paid test is approved).
- [ ] Ads Manager → **Tools → Events → Web events → Set up web events** → create a pixel for `<domain>`. Paste its ID into Vercel (`NEXT_PUBLIC_TIKTOK_PIXEL_ID`) and Coolify (`TIKTOK_PIXEL_ID`).
- [ ] In the pixel's settings → **Events API → Generate access token** → paste **straight into Coolify** (medusa-server and medusa-worker) as `TIKTOK_EVENTS_API_ACCESS_TOKEN`. Test events code → Coolify **staging only** as `TIKTOK_TEST_EVENT_CODE`.

## Step 12 · TikTok Shop Seller Center (45 min, then a wait for approval)
- [ ] Have these ready first (open them in tabs, don't paste them in chat):
  - Companies House number and the company name **exactly** as registered
  - Director's photo ID (passport or driving licence)
  - Proof of the business address (dated within ~3 months)
  - Business bank account details (UK account in the company's name)
  - UK return / warehouse address (where stock ships from)
- [ ] https://seller-uk.tiktok.com → **Sign up** → **Corporate seller (Limited company)**. Use the business email, turn on two-factor.
- [ ] Upload the documents, add the bank account, set the warehouse and return addresses, and link the brand's TikTok account.
- [ ] **Before accepting:** screenshot the commission and fee page shown in Seller Center and send it to the coordinator, so `COSTS.md` §6 gets the official figures.
- [ ] Wait for approval. API access for syncing orders into Medusa (`TIKTOK_SHOP_*` in `ENV.md`) comes after, with the coordinator.

## When you're done
Tell the coordinator chat "F1-06 done". It will tick the task and give you the next one.
