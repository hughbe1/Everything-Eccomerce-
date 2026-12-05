# infra/

Hosting, deploy config, CI and costs for every store. Owner: agent A6.

| File | What it's for |
|---|---|
| `COSTS.md` | Today's vendor prices (dated, sourced), the monthly total and what breaks first |
| `OWNER-SETUP.md` | Account sign-ups for the owner, one ≤ 45-minute step at a time |
| `ENV.md` | Every environment variable by name, per app and environment |
| `DOMAIN.md` | Domain, DNS, SSL and email checklist (blocked on the brand name) |
| `railway/medusa-server.json` | Railway config for the Medusa server: build, migrations before deploy, `/health` check |
| `railway/medusa-worker.json` | Railway config for the Medusa worker |
| `vercel/storefront.vercel.json` | Vercel config to copy to `store/storefront/vercel.json` (London functions, skip builds when unchanged, security headers) |
| `vercel/waitlist.vercel.json` | The same for `store/waitlist/vercel.json` |

CI lives in `.github/workflows/ci.yml` (+ `.github/actions/node-app`, `.github/scripts/node-checks.sh`); Dependabot in `.github/dependabot.yml`.

## How CI decides what to run
- Pull request: only the apps whose folders changed (or all, if CI files changed).
- Push to the base branch or "Run workflow": everything.
- A folder that doesn't exist yet → the job passes with a "skipped" note.
- Each app runs `npm ci`, then `lint`, `typecheck`, `test`, `build` **if the app defines that script** (missing ones are listed in the run summary).
- Backend gets a throwaway Postgres 17 + Redis 7 and also runs `test:unit`, `test:integration:modules`, `test:integration:http` if defined.
- `data/` gets its SQL migrations applied in order to a blank Postgres (with Supabase's `anon`, `authenticated`, `service_role` roles), plus Node or Python checks if it has a package.
- **Require only the "CI passed" check** in branch protection.

## Run the same checks on your Mac
```sh
bash .github/scripts/node-checks.sh store/storefront
```
