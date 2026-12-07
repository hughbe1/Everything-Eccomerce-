-- 0001_waitlist.sql: pre-launch waitlist sign-ups (owner: waitlist agent A4).
-- Written by store/waitlist/app/api/waitlist/route.ts through Supabase's REST API with the service key.
-- Idempotent: safe to run twice. Plain Postgres + Supabase roles (anon, authenticated, service_role).
--
-- Personal data: email only. consent_text/consented_at are the record of PECR/UK GDPR consent.
-- source + utm_* are campaign labels so sign-ups can be counted by channel; no IP, user agent or referrer is stored.
-- Analytics (A5) must read this through an aggregate view (counts by store_id/day/utm_source), never the email column.

create schema if not exists marketing;

create table if not exists marketing.waitlist (
  id            bigint generated always as identity primary key,
  store_id      text        not null default 'sleep',   -- which brand's store (T3-HANDOVER/04 §3)
  pillar        text        not null default 'rest',    -- wellness pillar: rest | movement | ritual
  email         text        not null,
  consent_text  text        not null,                   -- the exact sentence the person ticked
  consented_at  timestamptz not null,
  source        text        not null default 'hero',    -- where on the page: hero | footer
  utm_source    text,
  utm_medium    text,
  utm_campaign  text,
  utm_content   text,
  utm_term      text,
  unsubscribed_at timestamptz,                          -- set when someone opts out (kept for suppression)
  created_at    timestamptz not null default now(),
  constraint waitlist_email_lowercase check (email = lower(email)),
  constraint waitlist_email_shape check (email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'),
  constraint waitlist_pillar_known check (pillar in ('rest', 'movement', 'ritual')),
  constraint waitlist_store_email_unique unique (store_id, email)
);

create index if not exists waitlist_created_at_idx on marketing.waitlist (store_id, created_at);

comment on table marketing.waitlist is
  'Pre-launch waitlist. One row per (store_id, email). Contains personal data (email): analytics must use aggregate views only.';

-- Lock it down: no public access. The service role bypasses RLS; anon/authenticated get nothing.
alter table marketing.waitlist enable row level security;

-- Supabase roles only exist on Supabase; skip quietly on plain local Postgres.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on schema marketing from anon, authenticated;
    revoke all on marketing.waitlist from anon, authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant usage on schema marketing to service_role;
    grant select, insert, update on marketing.waitlist to service_role;
  end if;
end $$;
