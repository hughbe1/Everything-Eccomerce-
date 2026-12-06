# infra/

Hosting, deploy config, CI and costs for every store. Owner: agent A6.

| File | What it's for |
|---|---|
| `COSTS.md` | Today's vendor prices (dated, sourced), the monthly total and what breaks first |
| `OWNER-SETUP.md` | Account sign-ups for the owner, one ≤ 45-minute step at a time |
| `ENV.md` | Every environment variable by name, per app and environment |
| `DOMAIN.md` | Domain, DNS, SSL and email checklist (blocked on the brand name) |
| `HETZNER.md` | Backend hosting on Hetzner + Coolify (D-032): layout, what replaces Railway's extras, recovery, **monthly upkeep checklist** |
| `METABASE.md` | Where Metabase runs, its read-only database user and variables |
| `hetzner/cloud-init.yaml` | Pasted when creating the server: SSH keys only, auto security updates, fail2ban, swap, installs Coolify |
| `docker/medusa.Dockerfile` | One image for the Medusa server and worker (built in CI and by Coolify) |
| `docker/.dockerignore.example` | To copy to the repo root as `.dockerignore` (coordinator) |
| `scripts/compose.sh` | Runs `docker compose` or `docker-compose`, whichever is installed |
| `vercel/storefront.vercel.json` | Vercel config to copy to `store/storefront/vercel.json` (Frankfurt functions, skip builds when unchanged, security headers) |
| `vercel/waitlist.vercel.json` | The same for `store/waitlist/vercel.json` |

CI lives in `.github/workflows/ci.yml`; the uptime check in `.github/workflows/uptime.yml` (+ `.github/actions/node-app`, `.github/scripts/node-checks.sh`); Dependabot in `.github/dependabot.yml`.

## How CI decides what to run
- Pull request: only the apps whose folders changed (or all, if CI files changed).
- Push to the base branch or "Run workflow": everything.
- A folder that doesn't exist yet → the job passes with a "skipped" note.
- Each app runs `npm ci`, then `lint`, `typecheck`, `test`, `build` **if the app defines that script** (missing ones are listed in the run summary).
- Backend gets a throwaway Postgres 17 + Redis 7, builds the production Docker image, validates `store/docker-compose.yml` (with either Compose), and also runs `test:unit`, `test:integration:modules`, `test:integration:http` if defined.
- `data/` gets its SQL migrations applied in order to a blank Postgres (with Supabase's `anon`, `authenticated`, `service_role` roles), plus Node or Python checks if it has a package.
- **Require only the "CI passed" check** in branch protection.

## Run the same checks on your Mac
```sh
bash .github/scripts/node-checks.sh store/storefront
```
