-- 0003_research_and_economics.sql
-- Inputs for the future ROAS prediction model (built later by another agent) and for the
-- break-even lines on the dashboards. Design + tables only; no model here.
--
-- Loaded by the importer from research/inspiration/*.md (agent A8) where the tables parse,
-- and by hand later. Everything is dated and sourced (CLAUDE.md rule 6). Competitor rows hold
-- strategy evidence only (D-007, D-029): names, public ratings, ad counts. Never their assets.

-- ---------------------------------------------------------------- benchmarks
-- Market numbers we can compare ourselves with (and, much later, aggregates we could sell).
-- segment examples: 'uk_silk_sleep', 'us_tiktok_shop_silk_pillowcase', 'uk_tiktok_shop'.
create table if not exists analytics.benchmarks (
  benchmark_id        bigint generated always as identity primary key,
  metric              text not null,      -- 'units_sold', 'commission_rate', 'cvr', 'cpa_gbp', ...
  value               numeric not null,
  unit                text not null,      -- 'units', 'ratio', 'gbp', 'usd', 'days', 'count'
  segment             text not null,
  subject             text,               -- product / brand / listing the number is about
  market              text,               -- 'UK', 'US', 'PH', 'global'
  source_url          text,
  source_note         text,
  checked_at          date not null,
  confidence          text not null check (confidence in ('high', 'medium', 'low')),
  is_vendor_reported  boolean not null default false,   -- from the brand/vendor itself or an analytics vendor estimate
  source_file         text,
  natural_key         text not null unique,             -- importer idempotency
  is_sample           boolean not null default false
);

-- ---------------------------------------------------------------- competitors
create table if not exists analytics.competitors (
  competitor_id   text primary key,       -- slug, e.g. 'quince'
  name            text not null,
  url             text,
  segment         text not null default 'uk_silk_sleep',
  store_id        text not null default 'sleep' references analytics.stores (store_id),
  pillar          text not null default 'rest',
  review_rating   numeric(3,2),           -- best evidenced rating (out of 5)
  review_count    integer,
  review_source   text,
  score_reviews   smallint,               -- D-029 tests, 0–5 each (competitors.md §1)
  score_marketing smallint,
  score_store     smallint,
  verdict         text,
  checked_at      date not null,
  source_file     text,
  row_hash        text,
  is_sample       boolean not null default false
);

-- One observation of one signal for one competitor at one date. Append-only history:
-- re-checking a competitor adds rows; the model reads the time series.
create table if not exists analytics.competitor_signals (
  competitor_id  text not null references analytics.competitors (competitor_id) on delete cascade,
  signal         text not null check (signal in (
                   'active_ads', 'total_ads', 'new_ads_per_week', 'ad_age_days', 'partnership_ads',
                   'uk_reach_pct', 'price_gbp', 'offer', 'free_delivery_threshold_gbp',
                   'returns_days', 'review_rating', 'review_count', 'tiktok_units_sold', 'other')),
  value_num      numeric,
  value_text     text,
  source         text not null,
  checked_at     date not null,
  confidence     text not null default 'medium' check (confidence in ('high', 'medium', 'low')),
  is_vendor_reported boolean not null default false,
  is_sample      boolean not null default false,
  primary key (competitor_id, signal, checked_at, source)
);

-- ---------------------------------------------------------------- unit economics
-- One row per product (or variant) x channel x scenario at a date. contribution is per unit,
-- after the costs listed, BEFORE ad spend. Break-even ROAS = price / contribution;
-- break-even CPA = contribution (knowledge/00-strategy §4).
create table if not exists analytics.unit_economics (
  product          text not null,          -- product name or handle
  sku              text not null default '',  -- '' = whole product (all variants)
  store_id         text not null references analytics.stores (store_id),
  pillar           text not null,
  channel          text not null check (channel in ('web', 'meta', 'tiktok_shop')),
  scenario         text not null check (scenario in ('low', 'mid', 'high', 'actual')),  -- low/high = cost quote range
  valid_from       date not null,
  price_gbp        numeric(10,2) not null,
  landed_cost_gbp  numeric(10,2),          -- product + freight + duty + non-reclaimable import VAT
  shipping_gbp     numeric(10,2),          -- postage we pay
  payment_fee_gbp  numeric(10,2),
  marketplace_fee_gbp numeric(10,2),
  dice_cost_gbp    numeric(10,2),          -- expected dice-roll cost per unit (price / 6 on own store; 0 on TikTok Shop, D-031)
  contribution_gbp numeric(10,2) not null, -- before ad spend, after dice
  source           text not null,
  source_file      text,
  is_sample        boolean not null default false,
  primary key (product, sku, channel, scenario, valid_from)
);

-- Latest economics per product x channel with break-even lines (mid = average of low and high).
create or replace view analytics.unit_economics_latest as
with latest as (
  select distinct on (product, sku, channel, scenario) *
  from analytics.unit_economics
  where valid_from <= current_date and (not is_sample or analytics.show_sample())
  order by product, sku, channel, scenario, valid_from desc
), mid as (
  select product, sku, store_id, pillar, channel, max(valid_from) as valid_from,
         avg(price_gbp) as price_gbp,
         avg(landed_cost_gbp) as landed_cost_gbp,
         avg(dice_cost_gbp) as dice_cost_gbp,
         avg(contribution_gbp) as contribution_gbp,
         bool_or(is_sample) as is_sample
  from latest l
  -- 'actual' (real invoices) replaces the quote range once it exists.
  where l.scenario = 'actual'
     or not exists (select 1 from latest a where a.scenario = 'actual' and a.product = l.product and a.sku = l.sku and a.channel = l.channel)
  group by product, sku, store_id, pillar, channel
)
select product, sku, store_id, pillar, channel, valid_from,
       round(price_gbp, 2) as price_gbp,
       round(landed_cost_gbp, 2) as landed_cost_gbp,
       round(dice_cost_gbp, 2) as dice_cost_gbp,
       round(contribution_gbp, 2) as contribution_gbp,
       round(contribution_gbp / nullif(price_gbp, 0), 4) as contribution_pct,
       round(price_gbp / nullif(contribution_gbp, 0), 2) as breakeven_roas,
       round(contribution_gbp, 2) as breakeven_cpa_gbp,
       is_sample
from mid;

-- Store-level break-even lines: simple average across products sold on the channel.
-- Replaced by actual order mix once a store has >= min_n orders (see analytics.breakeven).
create or replace view analytics.breakeven_planned as
select store_id, pillar, channel,
       round(avg(price_gbp), 2) as avg_price_gbp,
       round(avg(contribution_gbp), 2) as avg_contribution_gbp,
       round(avg(price_gbp) / nullif(avg(contribution_gbp), 0), 2) as breakeven_roas,
       round(avg(contribution_gbp), 2) as breakeven_cpa_gbp,
       count(*) as products
from analytics.unit_economics_latest
group by store_id, pillar, channel;
