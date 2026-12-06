# Metabase (dashboards) on Hetzner

> Owner of where it runs and its variable names: A6 (infra). Owner of the dashboards and the `analytics` schema: A5 (data).
> Metabase **open source** edition: free, self-hosted (AGPL). Sources checked 2026-12-06: https://www.metabase.com/docs/latest/installation-and-operation/running-metabase-on-docker · https://www.metabase.com/articles/run-metabase-in-production-with-docker · https://www.metabase.com/docs/latest/configuring-metabase/environment-variables

## 1. Where it runs: same Hetzner server to start
| Option | Extra cost | Verdict |
|---|---|---|
| **Same CX33 server, memory-capped** | £0 | ✅ **Start here.** Java heap 1 GB, container limit 1.5 GB. Fits next to Medusa, Coolify and staging (`COSTS.md` §2 sizing) |
| Second small server, **CX23** (2 vCPU, 4 GB) managed by the same Coolify | €5.99 + €1.20 backups + €0.50 IPv4 = €7.69 ≈ **£6.41/month** (Hetzner prices checked 2026-12-05) | Move here when the main server's memory stays > 80% (Coolify graphs), or when dashboard queries slow the shop. Coolify manages several servers for free |

Metabase's own guide uses a 2 GB heap with a 3 GB container limit for production, and says hosts recommend at least 1 GB of RAM (2 GB once there's more than a little data). At our size, with a handful of dashboards, 1 GB heap is enough. If Metabase restarts with "OutOfMemory" in its logs, that's the signal to move to the CX23.

## 2. Set-up (Coolify, ≈ 30 min, after A5's first dashboard is ready)
1. Coolify → project "sleep" → `production` → **New resource → Service → Metabase** (the template comes with its own small Postgres for Metabase's settings, so nothing is stored in the H2 file database).
2. Set the variables in §4. Memory limit **1.5 GB** (resource → Advanced → Limits).
3. Domain: `https://metrics.<domain>` (until then, Coolify's `sslip.io` address).
4. First visit: create the admin account straight away (save it in Apple Passwords). Settings → Authentication: password rules on; invite only people who need it.
5. **Admin → Databases → Add**: PostgreSQL, using the Supabase **session pooler** host. User `metabase_reader.<project-ref>` (the pooler adds the project ref), the reader password, SSL **required**. Under "Schemas", choose **only `analytics`**.

## 3. The read-only database user (A5 writes the SQL, owner sets the password)
A5's migration creates the role **without** a password, so no secret is in git:
```sql
-- data/migrations/… (A5)
create role metabase_reader nologin;
grant usage on schema analytics to metabase_reader;
grant select on all tables in schema analytics to metabase_reader;
alter default privileges in schema analytics grant select on tables to metabase_reader;
alter role metabase_reader set default_transaction_read_only = on;
alter role metabase_reader set statement_timeout = '30s';
```
The owner then turns on login once, in **Supabase → SQL editor** (the password is generated in Apple Passwords and pasted only into Supabase and Metabase):
```sql
alter role metabase_reader with login password '<paste generated password>';
```
Rules this keeps: Metabase can't write anything, can't see Medusa's tables (customer names, emails, addresses) and can't run a query longer than 30 s. The analytics schema holds no personal data (A5's `privacy.md`).

## 4. Variables (names only; values in Coolify)
| Name | 🔒 | Value / notes |
|---|---|---|
| `MB_DB_TYPE` | | `postgres` (Metabase's own settings database, the template's Postgres) |
| `MB_DB_HOST` / `MB_DB_PORT` / `MB_DB_DBNAME` / `MB_DB_USER` | | set by the Coolify template |
| `MB_DB_PASS` | 🔒 | set by the Coolify template (generated) |
| `MB_ENCRYPTION_SECRET_KEY` | 🔒 | Encrypts the stored reader password. At least 16 characters; generate once with `openssl rand -base64 32`. **Never change it** or Metabase can't read its saved connections |
| `MB_SITE_URL` | | `https://metrics.<domain>` |
| `JAVA_OPTS` | | `-Xmx1g` (raise to `-Xmx2g` on the CX23) |
| `MB_ANON_TRACKING_ENABLED` | | `false` |

The reader connection (host, `metabase_reader.<project-ref>`, password) is entered in Metabase's admin screen, not as a variable.

## 5. Backups and upkeep
- Metabase's settings Postgres sits on the Hetzner server, so it's covered by **Hetzner daily backups**. For an extra copy, turn on Coolify's scheduled backup for that database.
- Dashboards are rebuilt from A5's specs in `data/dashboards/` if ever lost.
- Coolify updates the Metabase image when you click **Update** on the service; do it in the monthly upkeep (`HETZNER.md` §5).
