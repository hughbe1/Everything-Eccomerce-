# Owner setup: accounts and keys

> For: you, on your Apple Silicon Mac (Homebrew, `gh` signed in, OrbStack installed).
> **One step per sitting. Each step ≤ 45 minutes. Tick the boxes as you go; stopping halfway is fine.**
> This is FOUNDATION task **F1-06** plus the Stripe test setup for the storefront.

## The three rules
1. **Keys go into the provider's dashboard only** (Vercel, Railway). Never into chat, email, Slack, notes or git.
2. **Save every password in Apple Passwords** (built into macOS). Turn on two-factor login everywhere it's offered.
3. **Nothing in these steps costs money** unless the step says 💷. Stop at a 💷 and decide first.

Sign in with **GitHub** wherever it's offered: one fewer password, and it links your repo for you.

---

## Step 1 · Check your Mac (15 min)
- [ ] Open **OrbStack** once from Applications. Wait for the green "Running" dot. You can close the window; it keeps running.
- [ ] Open Terminal and paste these, one at a time:
  ```sh
  gh auth status          # should say "Logged in to github.com"
  node -v                 # needs v22.22 or newer (v24 is fine)
  docker version          # should print a Client and a Server section
  ```
- [ ] If `node -v` is older than v22.22: `brew install node@22`, then open a new Terminal window.
- [ ] Done. ☕

## Step 2 · Supabase: database (30 min)
- [ ] Go to https://supabase.com → **Start your project** → **Continue with GitHub**.
- [ ] Turn on two-factor: avatar → **Account preferences** → **Security** → Multi-factor auth.
- [ ] Create organisation **"Quiet Space – staging"**, plan **Free**.
- [ ] New project: name **`sleep-staging`**, region **West EU (London)**.
  - Database password: click **Generate a password**, then save it in Apple Passwords as "Supabase sleep-staging DB". Don't paste it anywhere else.
- [ ] Wait for the project to go green (2–3 min). Then **Project Settings → Database → SSL Configuration → Enforce SSL** on.
- [ ] Stop here. The **production** project is made in launch week (step 7), because it needs 💷 Pro.

## Step 3 · Railway: backend hosting (25 min)
- [ ] Go to https://railway.com → **Login** → **GitHub**. Allow access to the `Everything-Eccomerce-` repo only.
- [ ] Turn on two-factor: avatar → **Account Settings** → **Security**.
- [ ] You start on the **free trial** ($5 credit, 30 days, no card). That's all we need until the backend is merged.
- [ ] Don't create services yet. The backend agent's code has to land first; then step 8 takes 30 minutes.
- [ ] 💷 Later, when you add a card (Hobby, $5/month + usage), set **Usage → Usage limits**: hard limit **$25**, email alert at **$15**. That caps surprises.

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
- [ ] **Settings → Functions → Function Region** = **London (lhr1)**. **Settings → Build and Deployment → Node.js Version** = **22.x**.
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
- [ ] New project **`sleep-production`**, region **West EU (London)**, generated password saved in Apple Passwords.
- [ ] Enforce SSL (as in step 2).
- [ ] Next day: **Database → Backups** shows a daily backup. That's "backups on".

## Step 8 · Launch week: backend on Railway (40 min, once the backend PR is merged)
- [ ] In Railway: **New Project → Deploy from GitHub repo** → this repo. Rename the service **`medusa-server`**.
  - **Settings → Source → Root Directory** = `/store/backend`
  - **Settings → Config-as-code → Railway config file** = `/infra/railway/medusa-server.json`
- [ ] **+ Create → Database → Redis.**
- [ ] **+ Create → GitHub repo** again → rename **`medusa-worker`**, same Root Directory, config file `/infra/railway/medusa-worker.json`.
- [ ] Add variables to both services from `infra/ENV.md` §3. For `DATABASE_URL`: Supabase → **Connect → Session pooler** → copy → paste straight into Railway. For `JWT_SECRET` and `COOKIE_SECRET`, use Railway's generate button.
- [ ] **Settings → Networking → Generate Domain** on `medusa-server` only.
- [ ] Staging: **Environments → New Environment → `staging`** (duplicate). In staging: delete `medusa-worker`, set `MEDUSA_WORKER_MODE=shared`, and use the **staging** Supabase connection string.

---

# Later: sales channels (D-028)
> ⛔ **Not yet.** Do these **with the coordinator**, after (1) the brand name and domain exist, (2) Quiet Space Ltd is registered and (3) the business bank account is open. All three platforms check that your company name, address and bank details match exactly ("Ltd" vs "Limited" counts).
> Fees and requirements: `infra/COSTS.md` §6. Variable names: `infra/ENV.md` §3b.

## Step 9 · Meta: Business portfolio and Commerce Manager (45 min)
- [ ] https://business.facebook.com → **Create a business portfolio** named "Quiet Space Ltd". Use your business email. Turn on two-factor for everyone in the portfolio (**Settings → Security centre**).
- [ ] Add the store's Facebook Page and Instagram professional account to the portfolio.
- [ ] **Settings → Brand safety → Domains** → add `<domain>` → verify with the DNS TXT record in Cloudflare.
- [ ] **Events Manager → Connect data → Web** → create a **pixel** for `<domain>` (newer screens call it a "dataset"). Paste its ID into Vercel (`NEXT_PUBLIC_META_PIXEL_ID`) and Railway (`META_PIXEL_ID`).
- [ ] In the pixel: **Settings → Conversions API → Generate access token** (only people with developer access in the portfolio see this button). Paste it **straight into Railway** as `META_CAPI_ACCESS_TOKEN`. Then **Test events** → copy the test code into Railway **staging only** as `META_TEST_EVENT_CODE`.
- [ ] Stop here; step 10 needs the product feed from the build.

## Step 10 · Meta: Shop and catalogue (35 min)
- [ ] https://business.facebook.com/commerce → **Create a shop** → checkout method **on your website** → pick the Page and Instagram account.
- [ ] Catalogue → **Data sources → Data feed → Scheduled feed** → the product-feed URL the coordinator gives you (from Medusa), daily.
- [ ] Wait for review (Meta says it can take days). Fix anything it flags with the coordinator.

## Step 11 · TikTok: Business Center and pixel (30 min)
- [ ] https://business.tiktok.com → create a **Business Center** for Quiet Space Ltd (needs a TikTok for Business login). Turn on two-factor.
- [ ] Add the brand's TikTok account and create an **ad account** inside it (don't add a card or spend until a paid test is approved).
- [ ] Ads Manager → **Tools → Events → Web events → Set up web events** → create a pixel for `<domain>`. Paste its ID into Vercel (`NEXT_PUBLIC_TIKTOK_PIXEL_ID`) and Railway (`TIKTOK_PIXEL_ID`).
- [ ] In the pixel's settings → **Events API → Generate access token** → paste **straight into Railway** as `TIKTOK_EVENTS_API_ACCESS_TOKEN`. Test events code → Railway **staging only** as `TIKTOK_TEST_EVENT_CODE`.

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
