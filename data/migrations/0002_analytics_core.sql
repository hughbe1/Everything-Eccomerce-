-- 0002_analytics_core.sql
-- Analytics schema: reference tables, the markdown ledgers as rows, and the facts the
-- dashboards read. Plain SQL, safe to run more than once (CI applies every file with psql,
-- and `npm run migrate` applies them again with its own bookkeeping).
--
-- Privacy rule (data/privacy.md): NO personal data in this schema. No emails, names,
-- addresses, phone numbers, IPs or customer ids. Only counts, money and ids of things
-- we own (orders are referenced by Medusa order id, which identifies an order, not a person;
-- see privacy.md §2 for why this is acceptable and when it is not).
--
-- Every fact row carries store_id + pillar (multi-store, D-020) and, where an order or
-- ad is involved, channel (web / meta / tiktok_shop, D-028). Rows made by the sample seed
-- have is_sample = true and are hidden by every KPI view unless show_sample_data is on.

create schema if not exists analytics;

-- ---------------------------------------------------------------- settings
create table if not exists analytics.settings (
  key         text primary key,
  value       text not null,
  note        text,
  updated_at  timestamptz not null default now()
);

insert into analytics.settings (key, value, note) values
  ('min_aggregate_n', '10', 'An aggregate may leave the database only if it summarises at least this many records (privacy.md §3).'),
  ('show_sample_data', 'false', 'true = KPI views include rows with is_sample = true. Set by `npm run seed:sample`, reset by `npm run seed:clear`.'),
  ('dice_refund_amount_unit', 'major', 'Unit of dice_roll.refund_amount in the Medusa DB: major (pounds, like Medusa v2 amounts) or minor (pence, like the storefront preview type). Confirm with A2.'),
  ('repeat_window_days', '90', 'Window for the repeat-rate KPI (knowledge/08 §2: 90-day).')
on conflict (key) do nothing;

create or replace function analytics.setting(p_key text) returns text
language sql stable as $$ select value from analytics.settings where key = p_key $$;

create or replace function analytics.show_sample() returns boolean
language sql stable as $$ select coalesce((select value::boolean from analytics.settings where key = 'show_sample_data'), false) $$;

create or replace function analytics.min_n() returns integer
language sql stable as $$ select coalesce((select value::integer from analytics.settings where key = 'min_aggregate_n'), 10) $$;

-- ---------------------------------------------------------------- stores
-- 'all' is the portfolio itself (Quiet Space Ltd): ledger rows that apply to every store.
create table if not exists analytics.stores (
  store_id      text primary key,
  name          text not null,
  pillar        text not null check (pillar in ('rest', 'movement', 'ritual', 'all', 'other')),
  status        text not null default 'planning'
                check (status in ('idea', 'planning', 'validating', 'paid_test', 'scaling', 'parked', 'killed', 'portfolio')),
  launched_on   date,
  note          text
);

insert into analytics.stores (store_id, name, pillar, status, launched_on, note) values
  ('all',     'Portfolio (all stores)', 'all',      'portfolio', null, 'Rows that apply to every store'),
  ('sleep',   'Sleep',                  'rest',     'planning',  null, 'Brand name is a config token (BRAND_NAME); launch 2027-01-05 (D-025)'),
  ('studio',  'Studio',                 'movement', 'planning',  null, 'Store #2 after Sleep G1 (D-021, proposed)'),
  ('ritual',  'Ritual',                 'ritual',   'idea',      null, 'Store #3 (D-021, proposed); subscriptions later'),
  ('apparel', 'Apparel',                'other',    'parked',    null, 'Parked (D-021)')
on conflict (store_id) do nothing;

-- Maps a Medusa sales channel (by name) to our store and sales channel.
-- Medusa's own metadata (store, pillar, source) is used as a fallback (A1: sleep-tiktok-shop
-- carries {store, pillar, source: tiktok_shop}).
create table if not exists analytics.sales_channel_map (
  sales_channel_name text primary key,
  store_id           text not null references analytics.stores (store_id),
  channel            text not null check (channel in ('web', 'meta', 'tiktok_shop'))
);

insert into analytics.sales_channel_map values
  ('sleep', 'sleep', 'web'),
  ('sleep-tiktok-shop', 'sleep', 'tiktok_shop'),
  ('studio', 'studio', 'web'),
  ('ritual', 'ritual', 'web')
on conflict (sales_channel_name) do nothing;

-- Helper: pillar for a store.
create or replace function analytics.pillar_of(p_store text) returns text
language sql stable as $$ select coalesce((select pillar from analytics.stores where store_id = p_store), 'other') $$;

-- ---------------------------------------------------------------- ledgers (from markdown)
create table if not exists analytics.experiments (
  exp_id        text primary key,               -- EXP-001
  name          text not null,
  store_id      text not null references analytics.stores (store_id),
  pillar        text not null,
  stage         text,
  channel       text,                           -- Meta / TikTok / organic / site / email (as written)
  ice           numeric,
  status        text not null,                  -- planned / running / win / directional / loss / inconclusive
  started_on    date,
  ended_on      date,
  result        text,
  learning_id   text,
  source_file   text not null,
  row_hash      text not null,
  imported_at   timestamptz not null default now(),
  is_sample     boolean not null default false
);

-- Per-variant numbers for an experiment (from the "## Results" table of EXP-###.md when it uses
-- the "conversions / units" convention, or entered by hand / by a later job).
create table if not exists analytics.experiment_variants (
  exp_id        text not null references analytics.experiments (exp_id) on delete cascade,
  variant       text not null,                  -- 'A', 'B', ...
  is_control    boolean not null default false,
  units         numeric,                        -- visitors, sessions or impressions (the test's denominator)
  conversions   numeric,                        -- the primary metric's numerator
  spend_gbp     numeric(12,2),
  revenue_gbp   numeric(12,2),
  note          text,
  is_sample     boolean not null default false,
  primary key (exp_id, variant)
);

create table if not exists analytics.learnings (
  learning_id   text primary key,               -- L-001
  learned_on    date,
  store_id      text not null references analytics.stores (store_id),
  pillar        text not null,
  stage         text,
  tags          text[] not null default '{}',
  outcome       text not null,                  -- win / directional / loss / gotcha
  learning      text not null,
  evidence      text,
  applies_when  text,
  source_file   text not null,
  row_hash      text not null,
  imported_at   timestamptz not null default now(),
  is_sample     boolean not null default false
);

create table if not exists analytics.decisions (
  decision_id   text primary key,               -- D-001
  decided_on    date,
  store_id      text not null references analytics.stores (store_id),
  pillar        text not null,
  decision      text not null,
  why           text,
  alternatives  text,
  revisit_when  text,
  status        text not null,                  -- accepted / proposed / reversed / other
  status_text   text,
  source_file   text not null,
  row_hash      text not null,
  imported_at   timestamptz not null default now(),
  is_sample     boolean not null default false
);

-- ---------------------------------------------------------------- traffic, email, content
-- Sessions are not in Medusa. Filled from the analytics tool (GA4 / Plausible export) per day.
create table if not exists analytics.daily_traffic (
  day               date not null,
  store_id          text not null references analytics.stores (store_id),
  pillar            text not null,
  channel           text not null check (channel in ('web', 'meta', 'tiktok_shop')),
  sessions          integer not null check (sessions >= 0),
  sessions_with_atc integer check (sessions_with_atc >= 0),
  source            text not null,              -- 'ga4', 'plausible', 'tiktok_seller_center', 'sample'
  is_sample         boolean not null default false,
  primary key (day, store_id, channel, source)
);

-- Email list size per day from the email tool export (counts only, never addresses).
create table if not exists analytics.email_list_daily (
  day              date not null,
  store_id         text not null references analytics.stores (store_id),
  pillar           text not null,
  new_subscribers  integer not null default 0,
  unsubscribes     integer not null default 0,
  list_size        integer,
  source           text not null,
  is_sample        boolean not null default false,
  primary key (day, store_id, source)
);

create table if not exists analytics.content_posts (
  post_id       text primary key,               -- platform id or our own slug (e.g. BIP-01-tiktok)
  store_id      text not null references analytics.stores (store_id),
  pillar        text not null,
  platform      text not null check (platform in ('tiktok', 'instagram', 'facebook', 'youtube', 'pinterest', 'blog', 'email', 'other')),
  posted_on     date not null,
  format        text,                           -- video / carousel / static / live / article
  series        text,                           -- e.g. build-in-public, brand
  hook          text,
  url           text,
  is_paid       boolean not null default false,
  views         integer,
  likes         integer,
  comments      integer,
  shares        integer,
  saves         integer,
  link_clicks   integer,
  metrics_at    timestamptz,                    -- when the numbers were read
  is_sample     boolean not null default false
);

-- ---------------------------------------------------------------- paid ads
-- One row per day x ad (or campaign when there is no ad-level export).
-- platform = where the money is spent; channel = where the order is placed (D-028).
create table if not exists analytics.ad_spend (
  day                  date not null,
  store_id             text not null references analytics.stores (store_id),
  pillar               text not null,
  platform             text not null check (platform in ('meta', 'tiktok', 'google', 'pinterest', 'other')),
  channel              text not null check (channel in ('web', 'meta', 'tiktok_shop')),
  campaign             text not null,
  adset                text not null default '',
  creative             text not null default '',
  spend_gbp            numeric(12,2) not null check (spend_gbp >= 0),
  impressions          integer not null default 0,
  clicks               integer not null default 0,
  add_to_carts         integer,
  purchases            integer not null default 0,          -- platform-attributed
  purchase_value_gbp   numeric(12,2),                       -- platform-attributed
  source               text not null default 'manual',
  is_sample            boolean not null default false,
  primary key (day, store_id, platform, channel, campaign, adset, creative)
);

-- ---------------------------------------------------------------- targets
-- Starting targets from knowledge/08 §2 and knowledge/00-strategy §3. Replace after 4 weeks.
-- direction: 'min' = at least target, 'max' = at most target, 'range' = between min and max.
create table if not exists analytics.kpi_targets (
  store_id      text not null references analytics.stores (store_id),
  kpi           text not null,
  direction     text not null check (direction in ('min', 'max', 'range')),
  target_min    numeric,
  target_max    numeric,
  unit          text not null,
  valid_from    date not null default date '2026-12-02',
  source        text not null,
  primary key (store_id, kpi, valid_from)
);

insert into analytics.kpi_targets (store_id, kpi, direction, target_min, target_max, unit, source) values
  ('all',   'conversion_rate', 'range', 0.015, 0.03, 'ratio', 'knowledge/08 §2 (2026-12-02)'),
  ('all',   'atc_rate',        'range', 0.06,  0.10, 'ratio', 'knowledge/08 §2 (2026-12-02)'),
  ('all',   'repeat_rate_90d', 'min',   0.15,  null, 'ratio', 'knowledge/08 §2 (2026-12-02)'),
  ('all',   'contribution_margin', 'min', 0,   null, 'gbp',   'knowledge/08 §2: > 0 by week 6 of paid (2026-12-02)'),
  ('sleep', 'refund_rate',     'max',   null,  0.05, 'ratio', 'knowledge/08 §2: Sleep < 5% (2026-12-02)'),
  ('apparel','refund_rate',    'max',   null,  0.15, 'ratio', 'knowledge/08 §2: apparel < 15% (2026-12-02)'),
  ('all',   'refund_rate',     'max',   null,  0.05, 'ratio', 'knowledge/00-strategy §3 G3: < 5% (2026-12-02)'),
  ('all',   'mer_vs_breakeven','min',   1.3,   null, 'ratio', 'knowledge/08 §2: MER >= break-even ROAS x 1.3 (2026-12-02)'),
  ('all',   'cpa_vs_breakeven','max',   null,  1.0,  'ratio', 'knowledge/08 §2: CPA <= break-even CPA (2026-12-02)')
on conflict do nothing;

-- Target for a store, falling back to the portfolio ('all') row. Latest valid_from wins.
create or replace function analytics.target(p_store text, p_kpi text)
returns table (direction text, target_min numeric, target_max numeric)
language sql stable as $$
  select t.direction, t.target_min, t.target_max
  from analytics.kpi_targets t
  where t.kpi = p_kpi and t.store_id in (p_store, 'all') and t.valid_from <= current_date
  order by (t.store_id = p_store) desc, t.valid_from desc
  limit 1
$$;

-- green / amber / red for a value against a target. Amber = within 20% of the line.
create or replace function analytics.traffic_light(p_value numeric, p_direction text, p_min numeric, p_max numeric)
returns text language sql immutable as $$
  select case
    when p_value is null or p_direction is null then 'grey'
    when p_direction = 'min' then case when p_value >= p_min then 'green'
                                       when p_value >= p_min - abs(p_min) * 0.2 then 'amber' else 'red' end
    when p_direction = 'max' then case when p_value <= p_max then 'green'
                                       when p_value <= p_max + abs(p_max) * 0.2 then 'amber' else 'red' end
    else case when p_value between p_min and p_max then 'green'
              when p_value > p_max then 'green'
              when p_value >= p_min * 0.8 then 'amber' else 'red' end
  end
$$;

-- ---------------------------------------------------------------- cost assumptions
-- Costs Medusa doesn't know (payment fees, postage we pay, marketplace commission).
-- Each row is dated and sourced (CLAUDE.md rule 6). Latest valid_from wins.
create table if not exists analytics.cost_assumptions (
  store_id     text not null references analytics.stores (store_id),
  channel      text not null check (channel in ('web', 'meta', 'tiktok_shop')),
  key          text not null check (key in (
                 'payment_fee_pct', 'payment_fee_fixed_gbp', 'postage_cost_per_order_gbp',
                 'marketplace_commission_pct', 'marketplace_fee_per_order_gbp', 'creator_commission_pct')),
  value        numeric not null,
  valid_from   date not null,
  source       text not null,
  primary key (store_id, channel, key, valid_from)
);

insert into analytics.cost_assumptions (store_id, channel, key, value, valid_from, source) values
  ('all', 'web',         'payment_fee_pct',              0.02, '2026-12-05', 'Assumption 2% + 25p (research/inspiration/suppliers.md §4, 2026-12-05). Re-verify against Stripe/PayPal UK pricing'),
  ('all', 'web',         'payment_fee_fixed_gbp',        0.25, '2026-12-05', 'Assumption 2% + 25p (research/inspiration/suppliers.md §4, 2026-12-05)'),
  ('all', 'web',         'postage_cost_per_order_gbp',   2.75, '2026-12-05', 'Midpoint of £2.00–3.50 Tracked 48 (research/inspiration/suppliers.md §4, 2026-12-05)'),
  ('all', 'meta',        'payment_fee_pct',              0.02, '2026-12-05', 'Meta checkout lands on our site (D-028): same as web'),
  ('all', 'meta',        'payment_fee_fixed_gbp',        0.25, '2026-12-05', 'Same as web'),
  ('all', 'meta',        'postage_cost_per_order_gbp',   2.75, '2026-12-05', 'Same as web'),
  ('all', 'tiktok_shop', 'marketplace_commission_pct',   0.09, '2026-12-05', '9% UK standard (research/inspiration/tiktok-shop.md §4, third-party guides, 2026-12-05). Verify in Seller Center'),
  ('all', 'tiktok_shop', 'marketplace_fee_per_order_gbp',0.50, '2026-12-05', '£0.50 self-ship fee (research/inspiration/tiktok-shop.md §4, 2026-12-05, start date conflicts)'),
  ('all', 'tiktok_shop', 'creator_commission_pct',       0.15, '2026-12-05', 'Assumed 10–15% creator commission, 15% used (research/inspiration/tiktok-shop.md §3, 2026-12-05)'),
  ('all', 'tiktok_shop', 'postage_cost_per_order_gbp',   2.75, '2026-12-05', 'Same as web (self-ship)')
on conflict do nothing;

create or replace function analytics.cost(p_store text, p_channel text, p_key text, p_day date)
returns numeric language sql stable as $$
  select coalesce((
    select c.value from analytics.cost_assumptions c
    where c.key = p_key and c.channel = p_channel and c.store_id in (p_store, 'all') and c.valid_from <= p_day
    order by (c.store_id = p_store) desc, c.valid_from desc limit 1), 0)
$$;

-- ---------------------------------------------------------------- sample orders
-- Only used by the sample seed so the dashboards can be previewed before real orders exist.
-- Same columns as analytics.medusa_order_facts (0004). Never holds real data.
create table if not exists analytics.sample_order_facts (
  order_id          text primary key,
  created_at        timestamptz not null,
  store_id          text not null references analytics.stores (store_id),
  pillar            text not null,
  channel           text not null check (channel in ('web', 'meta', 'tiktok_shop')),
  item_gross        numeric(12,2) not null,
  shipping_charged  numeric(12,2) not null default 0,
  discounts         numeric(12,2) not null default 0,
  refunds           numeric(12,2) not null default 0,
  dice_rolled       boolean not null default false,
  dice_won          boolean not null default false,
  dice_refund       numeric(12,2) not null default 0,
  cogs              numeric(12,2),
  units             integer not null default 1,
  is_first_order    boolean not null default true,
  prev_order_at     timestamptz,
  prev2_order_at    timestamptz,
  is_sample         boolean not null default true check (is_sample)
);

create table if not exists analytics.sample_waitlist_daily (
  day       date not null,
  store_id  text not null references analytics.stores (store_id),
  source    text not null default 'sample',
  signups   integer not null,
  primary key (day, store_id, source)
);

-- ---------------------------------------------------------------- indexes
create index if not exists ad_spend_store_day on analytics.ad_spend (store_id, day);
create index if not exists content_posts_store_day on analytics.content_posts (store_id, posted_on);
create index if not exists sample_orders_store_day on analytics.sample_order_facts (store_id, created_at);

comment on schema analytics is 'Analytics for the Quiet Space Ltd wellness portfolio. No personal data (data/privacy.md).';
