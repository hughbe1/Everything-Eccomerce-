# Backend hosting on Hetzner + Coolify (D-032)

> One Hetzner Cloud server in **Nuremberg** runs everything for the Medusa backend, managed through **Coolify** (a free, self-hosted dashboard).
> Database: **Supabase** (Frankfurt). Storefront and waitlist: **Vercel** (functions in Frankfurt). Reasons and prices: `COSTS.md` §1–§4.
> Owner set-up: `OWNER-SETUP.md` steps 3 and 8. **Monthly upkeep: the checklist at the bottom (≤ 1 h/month).**

## 1. What runs where
```
Shoppers (UK) ──► Vercel edge (London) ──► Next.js functions (fra1, Frankfurt)
                                                │  HTTPS
                                                ▼
                 Hetzner CX33, Nuremberg ── Coolify (Traefik proxy, Let's Encrypt)
                   ├─ medusa-server    api.<domain>       (production)
                   ├─ medusa-worker    no public port     (production)
                   ├─ redis            private network    (production)
                   ├─ medusa-staging   api-staging.<domain> (MEDUSA_WORKER_MODE=shared)
                   └─ redis-staging    private network
                                                │  TLS, session pooler
                                                ▼
                 Supabase Postgres, Frankfurt: sleep-production (Pro, daily backups) · sleep-staging (Free)
```

## 2. What Railway gave us for free, and how we get it here
| Need | How it's covered | Owner effort |
|---|---|---|
| **HTTPS** | Coolify's Traefik proxy gets and renews Let's Encrypt certificates for every domain set on a resource | None after set-up |
| **Deploys from GitHub** | Coolify **GitHub App** on this repo. Staging redeploys on every push to the base branch (watch path `store/backend/**`). Production redeploys when you click **Deploy** after staging looks right | 2 min per release |
| **Build** | One image for server and worker: `infra/docker/medusa.Dockerfile` (CI builds it too, so a broken Dockerfile fails the PR, not the deploy) | None |
| **Database migrations** | Coolify **pre-deployment command** on medusa-server: `npx medusa db:migrate` | None |
| **Automatic restarts** | Docker restart policy `unless-stopped` (Coolify default) + Coolify health check on `/health` for the server | None |
| **Rollback** | Coolify → resource → **Deployments** → pick the previous one → Redeploy | 2 min when needed |
| **Backups** | Database: Supabase daily backups (7 days). Server (Coolify settings, Redis): **Hetzner daily backups**, 7 kept. Redis only holds jobs and cache; nothing to lose | None |
| **Security updates** | `unattended-upgrades` installs security updates daily and reboots at 04:30 UK time only if needed (`hetzner/cloud-init.yaml`). Coolify auto-updates itself (Settings → Auto update) | None |
| **Firewall** | **Hetzner Cloud Firewall** (outside the server, free): allow 22, 80, 443 and ICMP; port 8000 only from your home IP during set-up, then closed. Docker ignores on-server firewalls like ufw, so we don't rely on one | None after set-up |
| **SSH** | Keys only, passwords off, fail2ban bans repeated failures. Your Mac's key is added when the server is created | None |
| **Monitoring and alerts** | (1) Coolify **email/Telegram notifications**: deploy failed, container stopped or restarted, disk usage, server unreachable, patches. (2) **Outside check**: `.github/workflows/uptime.yml` hits `/health` every 10 min and GitHub emails you when it fails, even if the whole server is down. (3) Hetzner Console graphs for CPU/disk/network | Read alerts |
| **Logs** | Coolify → resource → Logs. Docker log rotation is set by Coolify's installer | When debugging |

## 3. Coolify resources (set up in `OWNER-SETUP.md` step 8)
Create a Coolify **project** "sleep" with two **environments**: `production` and `staging`.

**medusa-server** (Application → Public/Private repo via GitHub App)
- Build pack: **Dockerfile**. Base directory `/`. Dockerfile location `/infra/docker/medusa.Dockerfile`.
- Branch: `claude/affectionate-sagan-4fbj8v` (until the team moves to `main`). Watch paths: `store/backend/**`, `infra/docker/**`.
- Port `9000`. Domain `https://api.<domain>` (until the domain exists: Coolify's free `sslip.io` address).
- Health check: path `/health`, port 9000.
- Pre-deployment command: `npx medusa db:migrate`.
- Variables: `infra/ENV.md` §3 with `MEDUSA_WORKER_MODE=server`.

**medusa-worker**: same repo, Dockerfile and branch; **no domain**, health check off, no pre-deployment command; `MEDUSA_WORKER_MODE=worker`, `DISABLE_MEDUSA_ADMIN=true`.

**redis**: Coolify → New resource → Database → **Redis**. Not public. Copy its internal URL into both Medusa services as `REDIS_URL`.

**Staging**: in the `staging` environment, one **medusa-staging** (as medusa-server but `MEDUSA_WORKER_MODE=shared`, domain `api-staging.<domain>`, **auto-deploy on push on**) and one **redis-staging**. Uses the Supabase **staging** connection string and Stripe **test** keys. Stop it from the dashboard if the server is ever short of memory.

**Server settings**: Coolify → Servers → localhost → **Docker cleanup** on (weekly), **disk usage notification** at 80%.

## 4. Recovering from trouble
| Problem | Do this |
|---|---|
| A deploy broke the API | Coolify → medusa-server → Deployments → previous → **Redeploy** |
| Server unreachable (uptime email) | Hetzner Console → server → check it's running → **Power cycle**. Still dead after 10 min: **Backups → Restore** (≈ 15 min) |
| Disk almost full | Coolify → Servers → **Docker cleanup** now. Then check the database isn't on the box (it isn't) |
| Always at 100% CPU | Stop `medusa-staging`. Then Hetzner Console → **Rescale** to CX43 (≈ 2 min downtime) |
| Need a database restore | Supabase → Database → Backups → Restore (production only; staging has none) |

## 5. Monthly upkeep (≤ 1 h/month, first Monday, with the weekly review)
- [ ] **Email check (5 min):** any Coolify or uptime-failure emails this month you didn't act on?
- [ ] **Coolify → Servers → localhost (5 min):** disk < 70%, memory < 80% average. If not, see §4.
- [ ] **Hetzner Console → Backups (2 min):** 7 recent backups listed.
- [ ] **Supabase → Database → Backups (2 min):** yesterday's backup is there.
- [ ] **Coolify version (2 min):** Settings shows auto-update on and no "update failed" banner.
- [ ] **GitHub → Actions → Uptime (2 min):** recent runs green.
- [ ] **Dependabot PRs (≤ 20 min):** ask the coordinator to merge the green ones.
- [ ] **Bills (5 min):** Hetzner, Supabase, Vercel invoices match `COSTS.md`. Note anything new.
- [ ] **Every 3 months, test a restore (30 min, instead of the above):** restore yesterday's Supabase backup into the **staging** project (or a new free project) and check orders are there. A backup only counts once it has been restored.

If upkeep goes over 1 h/month two months running, that's D-032's revisit trigger: tell the coordinator.
