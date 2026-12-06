-- 0006_privacy_and_access.sql
-- Who can read what (data/privacy.md).
--  * analytics           internal only: the owner, Metabase (role analytics_reader), the importer.
--                        Never exposed to Supabase's public API roles (anon, authenticated).
--  * analytics_export    the ONLY place an aggregate may leave the database from. Every view here
--                        drops groups built from fewer than analytics.min_n() records (default 10).
--                        A future benchmarks API (data/api/benchmarks.openapi.yaml) reads only this.
-- Safe to re-run. Role statements are skipped where roles don't exist (plain Postgres in CI).

-- ---------------------------------------------------------------- roles
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'analytics_reader') then
    create role analytics_reader nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'benchmarks_api') then
    create role benchmarks_api nologin;
  end if;
exception when insufficient_privilege then
  raise notice 'Cannot create roles here; ask the database owner to create analytics_reader and benchmarks_api.';
end $$;

-- Keep Supabase's API roles (and everyone else) out of the analytics schema.
revoke all on schema analytics from public;
revoke all on all tables in schema analytics from public;
do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('revoke all on schema analytics from %I', r);
      execute format('revoke all on all tables in schema analytics from %I', r);
      execute format('revoke all on all functions in schema analytics from %I', r);
    end if;
  end loop;
end $$;

-- Helper functions read settings and other tables; run them as their owner so views stay usable
-- by read-only roles without granting those roles the underlying tables.
alter function analytics.setting(text)                     security definer set search_path = analytics, pg_temp;
alter function analytics.show_sample()                     security definer set search_path = analytics, pg_temp;
alter function analytics.min_n()                           security definer set search_path = analytics, pg_temp;
alter function analytics.pillar_of(text)                   security definer set search_path = analytics, pg_temp;
alter function analytics.target(text, text)                security definer set search_path = analytics, pg_temp;
alter function analytics.cost(text, text, text, date)      security definer set search_path = analytics, pg_temp;
alter function analytics.landed_cost_for(text, text, date) security definer set search_path = analytics, pg_temp;
alter function analytics.repeat_rate(text, date)           security definer set search_path = analytics, pg_temp;
alter function analytics.local_day(timestamptz)            security definer set search_path = analytics, pg_temp;
revoke execute on function analytics.refresh_source_views() from public;

do $$ begin
  if exists (select 1 from pg_roles where rolname = 'analytics_reader') then
    grant usage on schema analytics to analytics_reader;
    grant select on all tables in schema analytics to analytics_reader;
    alter default privileges in schema analytics grant select on tables to analytics_reader;
  end if;
end $$;

-- ---------------------------------------------------------------- export layer (>= min_n)
create schema if not exists analytics_export;
revoke all on schema analytics_export from public;

-- Weekly KPIs by pillar x channel across all stores ("UK wellness DTC"). A row exists only if it
-- summarises >= min_n real orders. Sample rows never leave.
create or replace view analytics_export.weekly_pillar_kpis as
select date_trunc('week', e.day)::date as week_start, e.pillar, e.channel,
       count(*) as orders,
       round(avg(e.revenue), 2) as aov_gbp,
       round(count(*) filter (where e.is_refunded)::numeric / count(*), 3) as refund_rate,
       round(count(*) filter (where e.dice_won)::numeric / nullif(count(*) filter (where e.dice_rolled), 0), 3) as dice_win_rate
from analytics.order_economics e
where not e.is_sample
group by 1, 2, 3
having count(*) >= analytics.min_n();

-- Conversion rate by pillar x channel x month: needs >= min_n orders AND >= min_n days of sessions.
create or replace view analytics_export.monthly_conversion as
select date_trunc('month', k.day)::date as month, k.pillar, k.channel,
       sum(k.orders) as orders, sum(k.sessions) as sessions,
       round(sum(k.orders)::numeric / nullif(sum(k.sessions), 0), 4) as conversion_rate
from analytics.daily_kpis k
where not k.is_sample and k.sessions is not null
group by 1, 2, 3
having sum(k.orders) >= analytics.min_n() and count(*) >= analytics.min_n();

-- Platform CPA ranges by pillar x platform x month (platform-reported purchases).
create or replace view analytics_export.monthly_cpa_ranges as
select date_trunc('month', a.day)::date as month, s.pillar, a.platform, a.channel,
       sum(a.purchases) as purchases,
       round(sum(a.spend_gbp) / nullif(sum(a.purchases), 0), 2) as cpa_gbp,
       count(distinct a.campaign) as campaigns
from analytics.ad_spend a join analytics.stores s using (store_id)
where not a.is_sample
group by 1, 2, 3, 4
having sum(a.purchases) >= analytics.min_n();

-- Offer/creative test outcomes by stage x channel (counts of tests, not their contents).
create or replace view analytics_export.experiment_outcomes as
select e.pillar, e.stage, e.channel, e.status, count(*) as experiments
from analytics.experiments e
where not e.is_sample and e.status in ('win', 'directional', 'loss', 'inconclusive')
group by 1, 2, 3, 4
having count(*) >= analytics.min_n();

do $$ begin
  if exists (select 1 from pg_roles where rolname = 'benchmarks_api') then
    grant usage on schema analytics_export to benchmarks_api;
    grant select on all tables in schema analytics_export to benchmarks_api;
  end if;
  if exists (select 1 from pg_roles where rolname = 'analytics_reader') then
    grant usage on schema analytics_export to analytics_reader;
    grant select on all tables in schema analytics_export to analytics_reader;
  end if;
end $$;
