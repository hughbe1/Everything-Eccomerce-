# Growth dashboards: cards, SQL and formulas

> Generated from `dashboards/definitions.ts` by `npm run dashboards:docs` (or `dashboards:sync`). Don't edit by hand.
> KPI formulas: `knowledge/08-analytics-dashboards` §2. Gates: `knowledge/00-strategy` §3. `{{store}}` is the Store filter.

## 1 · Weekly scorecard

Are we making money, where is it leaking, are we through the gate? Weeks start Monday (Europe/London). Formulas: knowledge/08 §2; gates: knowledge/00-strategy §3.

![1 · Weekly scorecard at phone width](screenshots/weekly-scorecard.png)

### Data status

- **Formula / meaning:** Says whether SAMPLE (made-up) rows are switched on. Real decisions need 'Real data only.'
- **Chart:** scalar

```sql
select banner from analytics.sample_data_status
```

### Revenue (this week vs last)

- **Formula / meaning:** Gross sales − discounts − refunds (refunds include dice-roll refunds)
- **Chart:** smartscalar

```sql
select week_start, revenue from analytics.weekly_scorecard where store_id = {{store}} and channel = 'all' order by week_start
```

### Orders

- **Formula / meaning:** Count of paid, non-cancelled orders
- **Chart:** smartscalar

```sql
select week_start, orders from analytics.weekly_scorecard where store_id = {{store}} and channel = 'all' order by week_start
```

### Conversion rate

- **Formula / meaning:** Orders ÷ sessions (target 1.5–3%)
- **Chart:** smartscalar

```sql
select week_start, conversion_rate from analytics.weekly_scorecard where store_id = {{store}} and channel = 'all' order by week_start
```

### AOV

- **Formula / meaning:** Revenue ÷ orders
- **Chart:** smartscalar

```sql
select week_start, aov from analytics.weekly_scorecard where store_id = {{store}} and channel = 'all' order by week_start
```

### Contribution margin (after dice)

- **Formula / meaning:** Revenue − COGS − postage − fees − ad spend; the dice cost is inside revenue via refunds (target > 0)
- **Chart:** smartscalar

```sql
select week_start, contribution_margin from analytics.weekly_scorecard where store_id = {{store}} and channel = 'all' order by week_start
```

### Dice-roll cost

- **Formula / meaning:** Sum of dice refunds for rolled 6s (pending counts), D-015. Expected ≈ 1/6 of own-store item value
- **Chart:** smartscalar

```sql
select week_start, dice_cost from analytics.weekly_scorecard where store_id = {{store}} and channel = 'all' order by week_start
```

### Refund rate (returns)

- **Formula / meaning:** Refunded orders ÷ orders; dice refunds excluded (target Sleep < 5%)
- **Chart:** smartscalar

```sql
select week_start, refund_rate from analytics.weekly_scorecard where store_id = {{store}} and channel = 'all' order by week_start
```

### Repeat rate (90-day)

- **Formula / meaning:** Customers with 2+ orders ÷ customers, 90 days to week end (target > 15%)
- **Chart:** smartscalar

```sql
select week_start, repeat_rate_90d from analytics.weekly_scorecard where store_id = {{store}} and channel = 'all' order by week_start
```

### This week by channel, with traffic lights

- **Formula / meaning:** Same formulas per channel (web / meta / tiktok_shop) and in total. Lights: green on target, amber within 20%, red off, grey no target or no data
- **Chart:** table

```sql
select channel, sessions, orders, conversion_rate, aov, revenue, dice_cost, contribution_margin, refund_rate, repeat_rate_90d,
       cvr_light, margin_light, refund_light, repeat_light, mer_light
from analytics.weekly_scorecard
where store_id = {{store}} and week_start = (select max(week_start) from analytics.weekly_scorecard where store_id = {{store}})
order by channel = 'all' desc, channel
```

### Validation gates (G1 → G2 → G3)

- **Formula / meaning:** G1 organic signal, G2 paid micro-test, G3 scale (knowledge/00-strategy §3). 'pass (manual check pending)' = all automatic checks pass
- **Chart:** table

```sql
select gate, status, checks_passed || ' / ' || checks_automatic as automatic_checks, failing
from analytics.gate_status where store_id = {{store}} order by gate
```

### Gate evidence

- **Formula / meaning:** Each check with its value and threshold. passed empty = manual owner check
- **Chart:** table

```sql
select gate, check_name, value, threshold, passed, note from analytics.gate_checks where store_id = {{store}} order by gate, check_name
```

### Revenue and contribution margin by week

- **Formula / meaning:** Revenue = gross sales − discounts − refunds; contribution margin = revenue − COGS − postage − fees − ad spend
- **Chart:** line

```sql
select week_start, revenue, contribution_margin, ad_spend from analytics.weekly_scorecard where store_id = {{store}} and channel = 'all' order by week_start
```

### Revenue by channel

- **Formula / meaning:** Own store (web), Meta (checkout on our site) and TikTok Shop (on-platform checkout, synced into Medusa), D-028
- **Chart:** bar

```sql
select week_start, channel, revenue from analytics.weekly_scorecard
where store_id = {{store}} and channel <> 'all' order by week_start, channel
```

### Week by week

- **Formula / meaning:** All the scorecard numbers, newest first
- **Chart:** table

```sql
select week_start, sessions, orders, conversion_rate, aov, revenue, discounts, refunds, dice_wins, dice_cost, cogs, cogs_complete,
       shipping_cost, fees, ad_spend, contribution_margin, refund_rate, repeat_rate_90d, mer, cpa
from analytics.weekly_scorecard where store_id = {{store}} and channel = 'all' order by week_start desc
```

### Targets in use

- **Formula / meaning:** analytics.kpi_targets: starting assumptions from knowledge/08 §2; replace after 4 weeks of real data
- **Chart:** table

```sql
select kpi, direction, target_min, target_max, unit, store_id as set_for, source from analytics.kpi_targets
where store_id in ({{store}}, 'all') order by kpi
```

## 2 · Growth: waitlist, content, email

The G1 inputs: sign-ups, organic posts and how they travel, email list growth. Counts only, never addresses (data/privacy.md).

![2 · Growth: waitlist, content, email at phone width](screenshots/growth.png)

### Data status

- **Formula / meaning:** Says whether SAMPLE (made-up) rows are switched on. Real decisions need 'Real data only.'
- **Chart:** scalar

```sql
select banner from analytics.sample_data_status
```

### Waitlist sign-ups (total)

- **Formula / meaning:** Sum of daily sign-ups (marketing.waitlist via a count-only view). G1 needs ≥ 100
- **Chart:** scalar

```sql
select coalesce(sum(waitlist_signups), 0) as signups from analytics.growth_daily where store_id = {{store}}
```

### Email list growth (this week)

- **Formula / meaning:** New subscribers this week (knowledge/08 §2)
- **Chart:** smartscalar

```sql
select week_start, sum(email_new_subscribers) as new_subscribers from analytics.growth_daily where store_id = {{store}} group by 1 order by 1
```

### Organic posts, last 28 days

- **Formula / meaning:** G1 needs 20–30 posts over 3–4 weeks
- **Chart:** scalar

```sql
select count(*) as posts from analytics.content_post_performance where store_id = {{store}} and not is_paid and posted_on > current_date - 28
```

### Waitlist sign-ups per day, by source

- **Formula / meaning:** Count of sign-ups per London day, split by source (utm/source column)
- **Chart:** bar

```sql
select day, source, sum(signups) as signups from analytics.waitlist_daily
where (store_id = {{store}} or {{store}} = 'all') and (not is_sample or analytics.show_sample()) group by 1, 2 order by 1
```

### Waitlist total and email list size

- **Formula / meaning:** Running waitlist total; email list size from the email tool export
- **Chart:** line

```sql
select day, waitlist_total, email_list_size from analytics.growth_daily where store_id = {{store}} order by day
```

### Posts and views per week

- **Formula / meaning:** Organic posts per week and the views they got
- **Chart:** combo

```sql
select week_start, sum(organic_posts) as posts, sum(post_views) as views, sum(post_link_clicks) as link_clicks
from analytics.growth_daily where store_id = {{store}} group by 1 order by 1
```

### Top posts (views vs median)

- **Formula / meaning:** views ÷ the account's median views; G1 needs one post at ≥ 3x. Click rate = link clicks ÷ views
- **Chart:** table

```sql
select posted_on, platform, series, format, hook, views, views_vs_median, link_clicks, click_rate
from analytics.content_post_performance where store_id = {{store}} and not is_paid order by views desc nulls last limit 15
```

## 3 · Paid ads

Empty until spend starts (D-003: no ads before G1). Platform CPA/ROAS are the ad platform's attribution; MER and blended CPA use our own orders.

![3 · Paid ads at phone width](screenshots/paid-ads.png)

### Data status

- **Formula / meaning:** Says whether SAMPLE (made-up) rows are switched on. Real decisions need 'Real data only.'
- **Chart:** scalar

```sql
select banner from analytics.sample_data_status
```

### MER (blended ROAS)

- **Formula / meaning:** Total revenue ÷ total ad spend (target ≥ break-even ROAS × 1.3)
- **Chart:** smartscalar

```sql
select week_start, mer from analytics.weekly_scorecard where store_id = {{store}} and channel = 'all' order by week_start
```

### Blended CPA

- **Formula / meaning:** Ad spend ÷ new customers (target ≤ break-even CPA)
- **Chart:** smartscalar

```sql
select week_start, cpa from analytics.weekly_scorecard where store_id = {{store}} and channel = 'all' order by week_start
```

### Ad spend

- **Formula / meaning:** Sum of spend across platforms
- **Chart:** smartscalar

```sql
select week_start, ad_spend from analytics.weekly_scorecard where store_id = {{store}} and channel = 'all' order by week_start
```

### Break-even ROAS / CPA

- **Formula / meaning:** Break-even ROAS = price ÷ contribution before ads; break-even CPA = contribution before ads. From actual orders (28 days, ≥ 10 orders) or planned unit economics
- **Chart:** table

```sql
select breakeven_roas, breakeven_cpa_gbp, basis from analytics.breakeven where store_id = {{store}}
```

### MER vs break-even line

- **Formula / meaning:** Weekly MER against break-even ROAS and the G3 line (× 1.3)
- **Chart:** line

```sql
select week_start, mer, breakeven_roas, round(breakeven_roas * 1.3, 2) as g3_line from analytics.weekly_scorecard where store_id = {{store}} and channel = 'all' and ad_spend > 0 order by week_start
```

### Spend by platform and channel

- **Formula / meaning:** Spend per week; platform = where money is spent, channel = where the order happens
- **Chart:** bar

```sql
select week_start, platform || ' → ' || channel as platform_channel, sum(spend_gbp) as spend
from analytics.paid_ads_weekly where store_id = {{store}} group by 1, 2 order by 1
```

### Campaigns, last 4 weeks

- **Formula / meaning:** CPA = spend ÷ platform purchases; ROAS = platform purchase value ÷ spend; vs break-even ROAS
- **Chart:** table

```sql
select platform, channel, campaign, sum(spend_gbp) as spend, sum(purchases) as purchases,
       round(sum(spend_gbp) / nullif(sum(purchases), 0), 2) as cpa_platform,
       round(sum(purchase_value_gbp) / nullif(sum(spend_gbp), 0), 2) as roas_platform,
       max(breakeven_roas) as breakeven_roas
from analytics.paid_ads_weekly where store_id = {{store}} and week_start > current_date - 28
group by 1, 2, 3 order by spend desc
```

### Creatives, last 4 weeks

- **Formula / meaning:** CTR = clicks ÷ impressions (G2 trend line: CTR ≥ 1.5%); CPA and ROAS as above
- **Chart:** table

```sql
select platform, campaign, creative, sum(spend_gbp) as spend, sum(impressions) as impressions,
       round(sum(clicks)::numeric / nullif(sum(impressions), 0), 4) as ctr, sum(purchases) as purchases,
       round(sum(spend_gbp) / nullif(sum(purchases), 0), 2) as cpa_platform,
       round(sum(purchase_value_gbp) / nullif(sum(spend_gbp), 0), 2) as roas_platform,
       case when sum(purchase_value_gbp) / nullif(sum(spend_gbp), 0) >= max(breakeven_roas) then 'above' else 'below' end as vs_breakeven
from analytics.paid_ads_weekly where store_id = {{store}} and week_start > current_date - 28
group by 1, 2, 3 order by spend desc
```

## 4 · Experiments and learnings

Tests from experiments/REGISTRY.md and EXP-### files (loaded by `npm run import`). ≥ 95% = significant, 80–95% = directional (knowledge/07).

![4 · Experiments and learnings at phone width](screenshots/experiments.png)

### Data status

- **Formula / meaning:** Says whether SAMPLE (made-up) rows are switched on. Real decisions need 'Real data only.'
- **Chart:** scalar

```sql
select banner from analytics.sample_data_status
```

### Tests by status

- **Formula / meaning:** Count of experiments per status
- **Chart:** row

```sql
select status, sum(experiments) as experiments from analytics.experiment_summary where store_id = {{store}} or {{store}} = 'all' or store_id = 'all' group by 1 order by 2 desc
```

### Running now

- **Formula / meaning:** Status running, with planned end date
- **Chart:** table

```sql
select exp_id, name, stage, channel, started_on, ended_on as planned_end from analytics.experiments
where status = 'running' and (store_id = {{store}} or {{store}} = 'all' or store_id = 'all') and (not is_sample or analytics.show_sample()) order by started_on
```

### Results by variant

- **Formula / meaning:** rate = conversions ÷ units; lift = rate ÷ control rate − 1; confidence = two-proportion z-test, two-sided
- **Chart:** table

```sql
select exp_id, name, status, variant, is_control, units, conversions, rate, lift_vs_control, confidence, reading
from analytics.experiment_results where (store_id = {{store}} or {{store}} = 'all' or store_id = 'all') and variant is not null
order by started_on desc nulls last, exp_id, variant
```

### Latest learnings

- **Formula / meaning:** learnings/LEARNINGS.md as rows (newest first)
- **Chart:** table

```sql
select learning_id, learned_on, outcome, stage, learning from analytics.learnings
where store_id in ({{store}}, 'all') or {{store}} = 'all' order by learning_id desc limit 12
```

### Decisions to revisit

- **Formula / meaning:** decisions/DECISIONS.md: proposed decisions and their revisit trigger
- **Chart:** table

```sql
select decision_id, decided_on, status, decision, revisit_when from analytics.decisions where status = 'proposed' order by decision_id desc
```
