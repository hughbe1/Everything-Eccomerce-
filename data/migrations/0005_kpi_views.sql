-- 0005_kpi_views.sql
-- KPI views. Formulas are exactly knowledge/08-analytics-dashboards §2 (single source of truth):
--   Revenue              = Gross sales − discounts − refunds
--   Contribution margin  = Revenue − COGS − shipping − fees − ad spend
--   MER (blended ROAS)   = Total revenue ÷ total ad spend
--   CPA / CAC            = Ad spend ÷ new customers
--   Conversion rate      = Orders ÷ sessions
--   Add-to-cart rate     = Sessions with ATC ÷ sessions
--   AOV                  = Revenue ÷ orders
--   Refund/return rate   = Refunded orders ÷ orders
--   Repeat rate (90-day) = Customers with 2+ orders ÷ customers   (in the 90 days to the period end)
--   Email list growth    = New subscribers per week
-- How our data maps onto them (data/SCHEMA.md §4):
--   * Gross sales = item prices × quantity + delivery charged, before discounts.
--   * Refunds = money refunded for returns etc. PLUS the dice-roll refund (D-015). The dice cost
--     is shown on its own (dice_cost) and is counted once a 6 is rolled, even if the refund is
--     still pending. A dice refund does NOT make an order a "refunded order" in refund rate:
--     refund rate is about returns, the dice is a promotion.
--   * Shipping (cost) = postage we pay (cost_assumptions), not the delivery charge.
--   * Fees = payment fees on web/meta, marketplace + creator commission on TikTok Shop.
--   * Ratios are always recomputed from summed parts, never averaged.
-- Sample rows (is_sample) are hidden unless analytics.settings.show_sample_data = 'true'.

-- ---------------------------------------------------------------- helpers
create or replace function analytics.local_day(p_ts timestamptz) returns date
language sql stable as $$ select (p_ts at time zone coalesce(analytics.setting('report_timezone'), 'Europe/London'))::date $$;

-- Standard normal CDF (Abramowitz & Stegun 7.1.26, error < 1.5e-7). Used for test confidence.
create or replace function analytics.norm_cdf(z double precision) returns double precision
language sql immutable as $$
  select case when z is null then null else
    0.5 * (1 + sign(z) * (1 - (
      ((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t
      * exp(-(z * z) / 2)))
  end
  from (select 1.0 / (1 + 0.3275911 * abs(z) / sqrt(2.0)) as t) x
$$;

-- ---------------------------------------------------------------- per-order economics
create or replace view analytics.order_economics as
select f.order_id,
       analytics.local_day(f.created_at) as day,
       f.created_at, f.store_id, f.pillar, f.channel,
       f.item_gross + f.shipping_charged                     as gross_sales,
       f.discounts,
       f.refunds                                             as refunds_non_dice,
       f.dice_rolled, f.dice_won,
       f.dice_refund                                         as dice_cost,
       f.refunds + f.dice_refund                             as refunds,
       f.item_gross + f.shipping_charged - f.discounts - f.refunds - f.dice_refund as revenue,
       f.cogs,
       (f.cogs is not null)                                  as cogs_known,
       analytics.cost(f.store_id, f.channel, 'postage_cost_per_order_gbp', analytics.local_day(f.created_at)) as postage_cost,
       round(
         (f.item_gross + f.shipping_charged - f.discounts) * (
             analytics.cost(f.store_id, f.channel, 'payment_fee_pct', analytics.local_day(f.created_at))
           + analytics.cost(f.store_id, f.channel, 'marketplace_commission_pct', analytics.local_day(f.created_at))
           + analytics.cost(f.store_id, f.channel, 'creator_commission_pct', analytics.local_day(f.created_at)))
         + analytics.cost(f.store_id, f.channel, 'payment_fee_fixed_gbp', analytics.local_day(f.created_at))
         + analytics.cost(f.store_id, f.channel, 'marketplace_fee_per_order_gbp', analytics.local_day(f.created_at)), 2) as fees,
       (f.refunds > 0)                                       as is_refunded,
       f.is_first_order, f.prev_order_at, f.prev2_order_at, f.units, f.is_sample
from analytics.order_facts f
where not f.is_sample or analytics.show_sample();

-- ---------------------------------------------------------------- daily KPIs
-- Grain: day x store x channel. Sessions and ad spend are joined on the same channel.
create or replace view analytics.daily_kpis as
with o as (
  select day, store_id, pillar, channel,
         count(*) as orders,
         count(*) filter (where is_first_order) as new_customers,
         sum(units) as units,
         sum(gross_sales) as gross_sales, sum(discounts) as discounts,
         sum(refunds) as refunds, sum(refunds_non_dice) as refunds_non_dice,
         count(*) filter (where is_refunded) as refunded_orders,
         count(*) filter (where dice_won) as dice_wins,
         count(*) filter (where dice_rolled) as dice_rolls,
         sum(dice_cost) as dice_cost,
         sum(revenue) as revenue,
         sum(coalesce(cogs, 0)) as cogs,
         bool_and(cogs_known) as cogs_complete,
         sum(postage_cost) as shipping_cost,
         sum(fees) as fees,
         bool_or(is_sample) as has_sample
  from analytics.order_economics
  group by 1, 2, 3, 4
), t as (
  select day, store_id, pillar, channel, sum(sessions) as sessions, sum(sessions_with_atc) as sessions_with_atc,
         bool_or(is_sample) as has_sample
  from analytics.daily_traffic
  where not is_sample or analytics.show_sample()
  group by 1, 2, 3, 4
), a as (
  select day, store_id, pillar, channel, sum(spend_gbp) as ad_spend, bool_or(is_sample) as has_sample
  from analytics.ad_spend
  where not is_sample or analytics.show_sample()
  group by 1, 2, 3, 4
), k as (
  select day, store_id, pillar, channel from o
  union select day, store_id, pillar, channel from t
  union select day, store_id, pillar, channel from a
)
select k.day, k.store_id, k.pillar, k.channel,
       t.sessions, t.sessions_with_atc,
       coalesce(o.orders, 0) as orders,
       coalesce(o.new_customers, 0) as new_customers,
       coalesce(o.units, 0) as units,
       coalesce(o.gross_sales, 0) as gross_sales,
       coalesce(o.discounts, 0) as discounts,
       coalesce(o.refunds, 0) as refunds,
       coalesce(o.refunds_non_dice, 0) as refunds_non_dice,
       coalesce(o.refunded_orders, 0) as refunded_orders,
       coalesce(o.dice_rolls, 0) as dice_rolls,
       coalesce(o.dice_wins, 0) as dice_wins,
       coalesce(o.dice_cost, 0) as dice_cost,
       coalesce(o.revenue, 0) as revenue,
       coalesce(o.cogs, 0) as cogs,
       coalesce(o.cogs_complete, true) as cogs_complete,
       coalesce(o.shipping_cost, 0) as shipping_cost,
       coalesce(o.fees, 0) as fees,
       coalesce(a.ad_spend, 0) as ad_spend,
       coalesce(o.revenue, 0) - coalesce(o.cogs, 0) - coalesce(o.shipping_cost, 0) - coalesce(o.fees, 0) as contribution_before_ads,
       coalesce(o.revenue, 0) - coalesce(o.cogs, 0) - coalesce(o.shipping_cost, 0) - coalesce(o.fees, 0) - coalesce(a.ad_spend, 0) as contribution_margin,
       round(coalesce(o.orders, 0)::numeric / nullif(t.sessions, 0), 4) as conversion_rate,
       round(t.sessions_with_atc::numeric / nullif(t.sessions, 0), 4) as atc_rate,
       round(o.revenue / nullif(o.orders, 0), 2) as aov,
       round(o.refunded_orders::numeric / nullif(o.orders, 0), 4) as refund_rate,
       round(o.revenue / nullif(a.ad_spend, 0), 2) as mer,
       round(nullif(a.ad_spend, 0) / nullif(o.new_customers, 0), 2) as cpa,
       coalesce(o.has_sample, false) or coalesce(t.has_sample, false) or coalesce(a.has_sample, false) as is_sample
from k
left join o using (day, store_id, pillar, channel)
left join t using (day, store_id, pillar, channel)
left join a using (day, store_id, pillar, channel);

-- ---------------------------------------------------------------- repeat rate
-- Customers with 2+ orders in the 90 days to p_end ÷ customers with 1+ order in that window.
-- Uses each order's previous-order timestamps, so no customer id ever leaves Medusa.
create or replace function analytics.repeat_rate(p_store text, p_end date)
returns table (customers bigint, repeat_customers bigint, repeat_rate numeric)
language sql stable as $$
  with w as (
    select (p_end - coalesce(analytics.setting('repeat_window_days'), '90')::int + 1) as ws, p_end as we
  ), x as (
    select
      count(*) filter (where e.prev_order_at is null or analytics.local_day(e.prev_order_at) < w.ws) as customers,
      count(*) filter (where analytics.local_day(e.prev_order_at) >= w.ws
                         and (e.prev2_order_at is null or analytics.local_day(e.prev2_order_at) < w.ws)) as repeat_customers
    from analytics.order_economics e, w
    where e.day between w.ws and w.we and (p_store = 'all' or e.store_id = p_store)
  )
  select customers, repeat_customers, round(repeat_customers::numeric / nullif(customers, 0), 4) from x
$$;

-- ---------------------------------------------------------------- break-even lines
-- Actual order mix (last 28 days) once a store has >= min_n orders; otherwise planned unit economics.
create or replace view analytics.breakeven as
with actual as (
  select store_id, count(*) as orders,
         sum(revenue) as revenue,
         sum(revenue - coalesce(cogs, 0) - postage_cost - fees) as contribution
  from analytics.order_economics
  where day > current_date - 28
  group by store_id
), planned as (
  select store_id, avg(breakeven_roas) as be_roas, avg(breakeven_cpa_gbp) as be_cpa
  from analytics.breakeven_planned where channel = 'web' group by store_id
)
select s.store_id, s.pillar,
       case when a.orders >= analytics.min_n() and a.contribution > 0 then round(a.revenue / a.contribution, 2) else round(p.be_roas, 2) end as breakeven_roas,
       case when a.orders >= analytics.min_n() and a.contribution > 0 then round(a.contribution / a.orders, 2) else round(p.be_cpa, 2) end as breakeven_cpa_gbp,
       case when a.orders >= analytics.min_n() and a.contribution > 0 then 'actual_28d'
            when p.be_roas is not null then 'planned_unit_economics' else 'unknown' end as basis
from analytics.stores s
left join actual a on a.store_id = s.store_id
left join planned p on p.store_id = s.store_id
where s.store_id <> 'all';

-- ---------------------------------------------------------------- weekly scorecard
-- One row per ISO week (Monday start) x store x channel, plus channel = 'all' per store and a
-- portfolio row (store_id = 'all'). Lights compare with analytics.kpi_targets.
create or replace view analytics.weekly_scorecard as
with d as (
  select date_trunc('week', day)::date as week_start, * from analytics.daily_kpis
), g as (
  select week_start,
         coalesce(store_id, 'all') as store_id,
         case when grouping(store_id) = 1 then 'all' else max(pillar) end as pillar,
         coalesce(channel, 'all') as channel,
         sum(sessions) as sessions, sum(sessions_with_atc) as sessions_with_atc,
         sum(orders) as orders, sum(new_customers) as new_customers,
         sum(gross_sales) as gross_sales, sum(discounts) as discounts,
         sum(refunds) as refunds, sum(refunded_orders) as refunded_orders,
         sum(dice_rolls) as dice_rolls, sum(dice_wins) as dice_wins, sum(dice_cost) as dice_cost,
         sum(revenue) as revenue, sum(cogs) as cogs, bool_and(cogs_complete) as cogs_complete,
         sum(shipping_cost) as shipping_cost, sum(fees) as fees, sum(ad_spend) as ad_spend,
         sum(contribution_before_ads) as contribution_before_ads,
         sum(contribution_margin) as contribution_margin,
         bool_or(is_sample) as is_sample
  from d
  group by grouping sets ((week_start, store_id, channel), (week_start, store_id), (week_start))
), r as (
  select g.*,
         round(orders::numeric / nullif(sessions, 0), 4) as conversion_rate,
         round(sessions_with_atc::numeric / nullif(sessions, 0), 4) as atc_rate,
         round(revenue / nullif(orders, 0), 2) as aov,
         round(refunded_orders::numeric / nullif(orders, 0), 4) as refund_rate,
         round(revenue / nullif(ad_spend, 0), 2) as mer,
         round(nullif(ad_spend, 0) / nullif(new_customers, 0), 2) as cpa
  from g
)
select r.week_start, r.week_start + 6 as week_end, r.store_id, r.pillar, r.channel,
       r.sessions, r.orders, r.conversion_rate, r.aov, r.gross_sales, r.discounts, r.revenue,
       r.refunds, r.dice_rolls, r.dice_wins, r.dice_cost, r.cogs, r.cogs_complete, r.shipping_cost, r.fees,
       r.ad_spend, r.contribution_before_ads, r.contribution_margin, r.refunded_orders, r.refund_rate,
       r.new_customers, r.mer, r.cpa, r.atc_rate,
       case when r.channel = 'all' then rr.repeat_rate end as repeat_rate_90d,
       b.breakeven_roas, b.breakeven_cpa_gbp,
       analytics.traffic_light(r.conversion_rate, tc.direction, tc.target_min, tc.target_max) as cvr_light,
       analytics.traffic_light(r.refund_rate, tf.direction, tf.target_min, tf.target_max) as refund_light,
       analytics.traffic_light(case when r.channel = 'all' then rr.repeat_rate end, tp.direction, tp.target_min, tp.target_max) as repeat_light,
       analytics.traffic_light(r.contribution_margin, tm.direction, tm.target_min, tm.target_max) as margin_light,
       analytics.traffic_light(r.mer / nullif(b.breakeven_roas, 0), te.direction, te.target_min, te.target_max) as mer_light,
       analytics.traffic_light(r.cpa / nullif(b.breakeven_cpa_gbp, 0), tq.direction, tq.target_min, tq.target_max) as cpa_light,
       r.is_sample
from r
left join lateral analytics.repeat_rate(r.store_id, r.week_start + 6) rr on true
left join analytics.breakeven b on b.store_id = r.store_id
left join lateral analytics.target(r.store_id, 'conversion_rate') tc on true
left join lateral analytics.target(r.store_id, 'refund_rate') tf on true
left join lateral analytics.target(r.store_id, 'repeat_rate_90d') tp on true
left join lateral analytics.target(r.store_id, 'contribution_margin') tm on true
left join lateral analytics.target(r.store_id, 'mer_vs_breakeven') te on true
left join lateral analytics.target(r.store_id, 'cpa_vs_breakeven') tq on true;

-- ---------------------------------------------------------------- growth
create or replace view analytics.content_post_performance as
with p as (
  select * from analytics.content_posts where not is_sample or analytics.show_sample()
), med as (
  select store_id, platform,
         percentile_cont(0.5) within group (order by views) as median_views
  from p where not is_paid and views is not null group by store_id, platform
)
select p.post_id, p.store_id, p.pillar, p.platform, p.posted_on, p.format, p.series, p.hook, p.url, p.is_paid,
       p.views, p.likes, p.comments, p.shares, p.saves, p.link_clicks,
       round(p.link_clicks::numeric / nullif(p.views, 0), 4) as click_rate,
       round(p.views / nullif(med.median_views, 0)::numeric, 2) as views_vs_median,
       p.is_sample
from p left join med using (store_id, platform);

create or replace view analytics.growth_daily as
with w as (
  select day, store_id, sum(signups) as waitlist_signups, bool_or(is_sample) as s
  from analytics.waitlist_daily where not is_sample or analytics.show_sample() group by 1, 2
), e as (
  select day, store_id, sum(new_subscribers) as email_new, sum(unsubscribes) as email_unsubs,
         max(list_size) as email_list_size, bool_or(is_sample) as s
  from analytics.email_list_daily where not is_sample or analytics.show_sample() group by 1, 2
), c as (
  select posted_on as day, store_id, count(*) filter (where not is_paid) as organic_posts,
         sum(views) as views, sum(link_clicks) as link_clicks, bool_or(is_sample) as s
  from analytics.content_post_performance group by 1, 2
), k as (
  select day, store_id from w union select day, store_id from e union select day, store_id from c
)
select k.day, date_trunc('week', k.day)::date as week_start, k.store_id, analytics.pillar_of(k.store_id) as pillar,
       coalesce(w.waitlist_signups, 0) as waitlist_signups,
       sum(coalesce(w.waitlist_signups, 0)) over (partition by k.store_id order by k.day) as waitlist_total,
       coalesce(e.email_new, 0) as email_new_subscribers,
       coalesce(e.email_unsubs, 0) as email_unsubscribes,
       e.email_list_size,
       coalesce(c.organic_posts, 0) as organic_posts,
       coalesce(c.views, 0) as post_views,
       coalesce(c.link_clicks, 0) as post_link_clicks,
       coalesce(w.s, false) or coalesce(e.s, false) or coalesce(c.s, false) as is_sample
from k
left join w using (day, store_id)
left join e using (day, store_id)
left join c using (day, store_id);

-- ---------------------------------------------------------------- paid ads
create or replace view analytics.paid_ads_daily as
select a.day, date_trunc('week', a.day)::date as week_start, a.store_id, a.pillar, a.platform, a.channel,
       a.campaign, a.adset, a.creative,
       a.spend_gbp, a.impressions, a.clicks, a.add_to_carts, a.purchases, a.purchase_value_gbp,
       round(a.clicks::numeric / nullif(a.impressions, 0), 4) as ctr,
       round(a.spend_gbp / nullif(a.clicks, 0), 2) as cpc,
       round(a.spend_gbp / nullif(a.purchases, 0), 2) as cpa_platform,
       round(a.purchase_value_gbp / nullif(a.spend_gbp, 0), 2) as roas_platform,
       b.breakeven_roas, b.breakeven_cpa_gbp, a.is_sample
from analytics.ad_spend a
left join analytics.breakeven b on b.store_id = a.store_id
where not a.is_sample or analytics.show_sample();

-- Weekly by platform / campaign / creative. CPA and ROAS here are PLATFORM-REPORTED (the ad
-- platform's attribution); MER and blended CPA in weekly_scorecard use our own orders.
create or replace view analytics.paid_ads_weekly as
select week_start, store_id, max(pillar) as pillar, platform, channel, campaign, creative,
       sum(spend_gbp) as spend_gbp, sum(impressions) as impressions, sum(clicks) as clicks,
       sum(purchases) as purchases, sum(purchase_value_gbp) as purchase_value_gbp,
       round(sum(clicks)::numeric / nullif(sum(impressions), 0), 4) as ctr,
       round(sum(spend_gbp) / nullif(sum(purchases), 0), 2) as cpa_platform,
       round(sum(purchase_value_gbp) / nullif(sum(spend_gbp), 0), 2) as roas_platform,
       max(breakeven_roas) as breakeven_roas,
       max(breakeven_cpa_gbp) as breakeven_cpa_gbp,
       case when sum(purchase_value_gbp) / nullif(sum(spend_gbp), 0) >= max(breakeven_roas) then 'above break-even'
            when sum(spend_gbp) > 0 and max(breakeven_roas) is not null then 'below break-even'
            else 'no data' end as vs_breakeven,
       bool_or(is_sample) as is_sample
from analytics.paid_ads_daily
group by week_start, store_id, platform, channel, campaign, creative;

-- ---------------------------------------------------------------- validation gates
-- knowledge/00-strategy §3. One row per store x gate x check. passed = NULL means a manual check.
create or replace view analytics.gate_checks as
with s as (select store_id, pillar from analytics.stores where status in ('planning', 'validating', 'paid_test', 'scaling')),
posts as (
  select store_id,
         count(*) filter (where not is_paid and posted_on > current_date - 28) as posts_28d,
         max(views_vs_median) filter (where not is_paid and posted_on > current_date - 28) as best_multiple
  from analytics.content_post_performance group by store_id
),
signups as (
  select store_id, greatest(sum(waitlist_signups), sum(email_new_subscribers)) as signups
  from analytics.growth_daily group by store_id
),
first_spend as (
  select store_id, min(day) as first_day, sum(spend_gbp) as spend,
         count(distinct nullif(creative, '')) filter (where spend_gbp > 0) as creatives,
         round(sum(clicks)::numeric / nullif(sum(impressions), 0), 4) as ctr
  from analytics.ad_spend where not is_sample or analytics.show_sample() group by store_id
),
organic_orders as (
  select e.store_id, count(*) as orders
  from analytics.order_economics e left join first_spend f using (store_id)
  where f.first_day is null or e.day < f.first_day group by e.store_id
),
paid_period as (
  select k.store_id, sum(k.ad_spend) as spend, sum(k.new_customers) as new_customers,
         round(sum(k.sessions_with_atc)::numeric / nullif(sum(k.sessions), 0), 4) as atc_rate
  from analytics.daily_kpis k join first_spend f using (store_id)
  where k.day >= f.first_day group by k.store_id
),
weeks as (
  select store_id, week_start, mer, breakeven_roas, refund_rate
  from analytics.weekly_scorecard
  where channel = 'all' and store_id <> 'all' and week_end < current_date
),
last2 as (
  select store_id,
         count(*) filter (where mer >= breakeven_roas * 1.3) as weeks_ok
  from (select *, row_number() over (partition by store_id order by week_start desc) as rn from weeks) x
  where rn <= 2 group by store_id
),
refund28 as (
  select store_id, round(count(*) filter (where is_refunded)::numeric / nullif(count(*), 0), 4) as refund_rate, count(*) as orders
  from analytics.order_economics where day > current_date - 28 group by store_id
)
select s.store_id, s.pillar, x.gate, x.check_name, x.value, x.threshold, x.passed, x.note
from s
left join posts p using (store_id)
left join signups su using (store_id)
left join organic_orders oo using (store_id)
left join first_spend fs using (store_id)
left join paid_period pp using (store_id)
left join last2 l2 using (store_id)
left join refund28 rf using (store_id)
left join analytics.breakeven b using (store_id)
cross join lateral (values
  ('G1', 'Organic posts in the last 28 days', coalesce(p.posts_28d, 0)::numeric, '>= 20', coalesce(p.posts_28d, 0) >= 20, '20–30 posts over 3–4 weeks'),
  ('G1', 'Best post views vs median', p.best_multiple, '>= 3x', coalesce(p.best_multiple >= 3, false), 'At least 1 post with >= 3x the account median'),
  ('G1', 'Waitlist/email sign-ups (or organic orders >= 5)', coalesce(su.signups, 0)::numeric, '>= 100 (or 5 orders)',
         coalesce(su.signups, 0) >= 100 or coalesce(oo.orders, 0) >= 5,
         'Organic orders before any ad spend: ' || coalesce(oo.orders, 0)),
  ('G2', 'Paid test spend (£)', coalesce(fs.spend, 0), '£300–600 per product', coalesce(fs.spend, 0) >= 300, 'Cap £600/product, £1,500/store'),
  ('G2', 'Creatives with spend', coalesce(fs.creatives, 0)::numeric, '>= 3 (x 2 angles)', coalesce(fs.creatives, 0) >= 3, 'Angles are a manual check'),
  ('G2', 'Blended CPA (£) vs break-even CPA', round(pp.spend / nullif(pp.new_customers, 0), 2), '<= £' || coalesce(b.breakeven_cpa_gbp::text, '?'),
         coalesce(pp.spend / nullif(pp.new_customers, 0) <= b.breakeven_cpa_gbp, false)
           or (coalesce(fs.ctr, 0) >= 0.015 and coalesce(pp.atc_rate, 0) >= 0.06),
         'Or trend: CTR ' || coalesce(fs.ctr::text, '?') || ' (>= 0.015) and ATC rate ' || coalesce(pp.atc_rate::text, '?') || ' (>= 0.06)'),
  ('G3', 'Last 2 weeks at MER >= break-even ROAS x 1.3', coalesce(l2.weeks_ok, 0)::numeric, '2 of 2', coalesce(l2.weeks_ok, 0) >= 2,
         'Break-even ROAS ' || coalesce(b.breakeven_roas::text, '?') || ' (' || coalesce(b.basis, 'unknown') || ')'),
  ('G3', 'Refund rate, last 28 days', rf.refund_rate, '< 0.05', coalesce(rf.refund_rate < 0.05 and rf.orders > 0, false), 'Dice refunds excluded'),
  ('G3', 'Supply can handle 3x volume', null::numeric, 'manual', null::boolean, 'Owner check with the supplier')
) as x (gate, check_name, value, threshold, passed, note);

create or replace view analytics.gate_status as
select store_id, pillar, gate,
       case when bool_and(passed) filter (where passed is not null) and bool_or(passed is null) then 'pass (manual check pending)'
            when bool_and(passed) filter (where passed is not null) then 'pass'
            else 'not yet' end as status,
       count(*) filter (where passed) as checks_passed,
       count(*) filter (where passed is not null) as checks_automatic,
       string_agg(case when passed is false then check_name end, '; ') as failing
from analytics.gate_checks
group by store_id, pillar, gate;

-- ---------------------------------------------------------------- experiments
-- Two-proportion z-test of each variant against the control (knowledge/07: >= 95% = significant,
-- 80–95% = directional). Confidence is two-sided: 1 − p.
create or replace view analytics.experiment_results as
with v as (
  select * from analytics.experiment_variants where not is_sample or analytics.show_sample()
), c as (
  select exp_id, units as c_units, conversions as c_conv from v where is_control
)
select e.exp_id, e.name, e.store_id, e.pillar, e.stage, e.channel, e.status, e.started_on, e.ended_on,
       e.result, e.learning_id,
       v.variant, v.is_control, v.units, v.conversions, v.spend_gbp, v.revenue_gbp,
       round(v.conversions / nullif(v.units, 0), 4) as rate,
       round((v.conversions / nullif(v.units, 0)) / nullif(c.c_conv / nullif(c.c_units, 0), 0) - 1, 4) as lift_vs_control,
       round(v.spend_gbp / nullif(v.conversions, 0), 2) as cost_per_conversion,
       z.z,
       round((case when v.is_control or z.z is null then null else 2 * analytics.norm_cdf(abs(z.z)) - 1 end)::numeric, 4) as confidence,
       case when v.is_control or z.z is null then null
            when 2 * analytics.norm_cdf(abs(z.z)) - 1 >= 0.95 then case when z.z > 0 then 'significant win' else 'significant loss' end
            when 2 * analytics.norm_cdf(abs(z.z)) - 1 >= 0.80 then 'directional'
            else 'inconclusive' end as reading,
       e.is_sample or coalesce(v.is_sample, false) as is_sample
from analytics.experiments e
left join v on v.exp_id = e.exp_id
left join c on c.exp_id = e.exp_id
left join lateral (
  select case when v.is_control then null else
    ((v.conversions / nullif(v.units, 0)) - (c.c_conv / nullif(c.c_units, 0)))
    / nullif(sqrt(((v.conversions + c.c_conv) / nullif(v.units + c.c_units, 0))
                  * (1 - (v.conversions + c.c_conv) / nullif(v.units + c.c_units, 0))
                  * (1 / nullif(v.units, 0) + 1 / nullif(c.c_units, 0))), 0)
  end::double precision as z
) z on true
where not e.is_sample or analytics.show_sample();

create or replace view analytics.experiment_summary as
select store_id, status, count(*) as experiments,
       count(*) filter (where learning_id is not null and learning_id not in ('', '—')) as with_learning,
       bool_or(is_sample) as is_sample
from analytics.experiments
where not is_sample or analytics.show_sample()
group by store_id, status;

-- Rows the dashboards show as a banner when sample data is on.
create or replace view analytics.sample_data_status as
select analytics.show_sample() as showing_sample_data,
       (select count(*) from analytics.sample_order_facts) as sample_orders,
       (select count(*) from analytics.ad_spend where is_sample) as sample_ad_rows,
       (select count(*) from analytics.content_posts where is_sample) as sample_posts,
       case when analytics.show_sample() then 'SAMPLE DATA ON: numbers below are made up for preview. Run `npm run seed:clear` to hide them.'
            else 'Real data only.' end as banner;
