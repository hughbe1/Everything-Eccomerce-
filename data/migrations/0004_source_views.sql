-- 0004_source_views.sql
-- Views over tables other agents own: Medusa orders (A1), the dice-roll table (A2) and the
-- waitlist (A4, marketing.waitlist from 0001). They are GUARDED: each view is built by
-- analytics.refresh_source_views(), which checks that the source tables and columns exist.
-- If they don't (fresh database, Medusa not migrated yet, A2 not merged), it builds an empty
-- stub with exactly the same columns, so the KPI views and dashboards still work.
--
-- Re-run after Medusa / A2 / A4 migrations:   select analytics.refresh_source_views();
-- (or `npm run views:refresh` in data/). It returns one line per view saying real or stub.
--
-- Column names were checked against a migrated Medusa 2.23.2 database (A1's branch
-- agent/backend, 2026-12-06); see data/SCHEMA.md §3 for the list and the assumptions.

insert into analytics.settings (key, value, note) values
  ('medusa_schema', 'public', 'Schema holding the Medusa tables (same database as analytics).'),
  ('dice_roll_table', 'public.dice_roll', 'Schema-qualified dice-roll table created by A2. Assumed columns: order_id (unique), roll, won, refund_amount, status, created_at.'),
  ('waitlist_table', 'marketing.waitlist', 'Waitlist table from 0001 (A4).'),
  ('report_timezone', 'Europe/London', 'Days and weeks are cut in this time zone.')
on conflict (key) do nothing;

-- True if every listed column exists on the table (schema-qualified name).
create or replace function analytics.has_columns(p_table text, p_columns text[])
returns boolean language sql stable as $$
  select to_regclass(p_table) is not null
     and not exists (
       select 1 from unnest(p_columns) c
       where not exists (
         select 1 from pg_attribute a
         where a.attrelid = to_regclass(p_table) and a.attname = c and a.attnum > 0 and not a.attisdropped))
$$;

-- Landed cost per unit for COGS: exact SKU first, then the product row; 'actual' beats the
-- quote midpoint. NULL when unknown (the KPI views then flag COGS as incomplete).
create or replace function analytics.landed_cost_for(p_sku text, p_product text, p_day date)
returns numeric language sql stable as $$
  select avg(u.landed_cost_gbp) from (
    select landed_cost_gbp, sku, scenario, valid_from,
           dense_rank() over (order by (sku <> '') desc, (scenario = 'actual') desc, valid_from desc) as r
    from analytics.unit_economics
    where channel = 'web' and not is_sample and landed_cost_gbp is not null and valid_from <= p_day
      and ((sku <> '' and sku = p_sku) or (sku = '' and lower(product) = lower(p_product)))
  ) u where u.r = 1
$$;

create or replace function analytics.refresh_source_views()
returns setof text language plpgsql as $fn$
declare
  m        text := coalesce(analytics.setting('medusa_schema'), 'public');
  dice_tbl text := coalesce(analytics.setting('dice_roll_table'), 'public.dice_roll');
  wl_tbl   text := coalesce(analytics.setting('waitlist_table'), 'marketing.waitlist');
  tz       text := coalesce(analytics.setting('report_timezone'), 'Europe/London');
  divisor  numeric := case when analytics.setting('dice_refund_amount_unit') = 'minor' then 100 else 1 end;
  has_medusa boolean;
  has_refunds boolean;
  has_shipping boolean;
  wl_day   text;
  wl_store text;
  wl_source text;
begin
  -- ------------------------------------------------------------ dice rolls (A2)
  if analytics.has_columns(dice_tbl, array['order_id', 'roll', 'won', 'refund_amount', 'status', 'created_at']) then
    execute format($v$
      create or replace view analytics.dice_rolls as
      select d.order_id::text                         as order_id,
             d.roll::smallint                         as roll,
             d.won::boolean                           as won,
             round(coalesce(d.refund_amount, 0)::numeric / %s, 2)::numeric(12,2) as refund_amount_gbp,
             d.status::text                           as status,
             d.created_at::timestamptz                as created_at,
             false                                    as is_stub
      from %s d $v$, divisor, dice_tbl);
    return next 'dice_rolls: real (' || dice_tbl || ')';
  else
    create or replace view analytics.dice_rolls as
    select null::text as order_id, null::smallint as roll, null::boolean as won,
           null::numeric(12,2) as refund_amount_gbp, null::text as status,
           null::timestamptz as created_at, true as is_stub
    where false;
    return next 'dice_rolls: stub (' || dice_tbl || ' not found or missing columns)';
  end if;

  -- ------------------------------------------------------------ Medusa orders (A1)
  has_medusa :=
        analytics.has_columns(m || '."order"', array['id', 'customer_id', 'sales_channel_id', 'status', 'is_draft_order', 'currency_code', 'metadata', 'created_at', 'deleted_at', 'version'])
    and analytics.has_columns(m || '.order_summary', array['order_id', 'version', 'totals', 'deleted_at'])
    and analytics.has_columns(m || '.order_item', array['order_id', 'version', 'item_id', 'quantity', 'unit_price', 'deleted_at'])
    and analytics.has_columns(m || '.order_line_item', array['id', 'variant_sku', 'product_title', 'unit_price', 'deleted_at'])
    and analytics.has_columns(m || '.sales_channel', array['id', 'name', 'metadata']);
  has_refunds :=
        analytics.has_columns(m || '.order_payment_collection', array['order_id', 'payment_collection_id', 'deleted_at'])
    and analytics.has_columns(m || '.payment', array['id', 'payment_collection_id', 'deleted_at'])
    and analytics.has_columns(m || '.refund', array['payment_id', 'amount', 'deleted_at']);
  has_shipping :=
        analytics.has_columns(m || '.order_shipping', array['order_id', 'version', 'shipping_method_id', 'deleted_at'])
    and analytics.has_columns(m || '.order_shipping_method', array['id', 'amount', 'deleted_at']);

  if has_medusa then
    execute format($v$
      create or replace view analytics.medusa_order_facts as
      with o as (
        select o.id, o.customer_id, o.version, o.metadata, o.created_at,
               sc.name as sc_name, sc.metadata as sc_meta
        from %1$s."order" o
        left join %1$s.sales_channel sc on sc.id = o.sales_channel_id
        where o.deleted_at is null and not coalesce(o.is_draft_order, false)
          and o.status::text not in ('draft', 'canceled')
          and upper(o.currency_code) = 'GBP'
      ), items as (
        select oi.order_id,
               sum(oi.quantity * coalesce(oi.unit_price, li.unit_price)) as item_gross,
               sum(oi.quantity)::int as units,
               sum(oi.quantity * analytics.landed_cost_for(li.variant_sku, li.product_title, current_date)) as cogs,
               bool_and(analytics.landed_cost_for(li.variant_sku, li.product_title, current_date) is not null) as cogs_known
        from %1$s.order_item oi
        join o on o.id = oi.order_id and o.version = oi.version
        join %1$s.order_line_item li on li.id = oi.item_id
        where oi.deleted_at is null and li.deleted_at is null
        group by oi.order_id
      ), summary as (
        select s.order_id, (s.totals ->> 'original_order_total')::numeric as order_total
        from %1$s.order_summary s join o on o.id = s.order_id and o.version = s.version
        where s.deleted_at is null
      ), ship as (
        select %2$s
      ), refunds as (
        select %3$s
      ), mapped as (
        select o.*,
               coalesce(map.store_id, o.sc_meta ->> 'store', o.sc_name, 'unknown') as store_id,
               case
                 when map.channel is not null and map.channel <> 'web' then map.channel
                 when o.sc_meta ->> 'source' = 'tiktok_shop' then 'tiktok_shop'
                 when lower(coalesce(o.metadata ->> 'channel', '')) = 'meta'
                   or lower(coalesce(o.metadata ->> 'utm_source', '')) in ('facebook', 'instagram', 'meta', 'fb', 'ig') then 'meta'
                 else 'web'
               end as channel
        from o left join analytics.sales_channel_map map on map.sales_channel_name = o.sc_name
      ), seq as (
        select m.id, m.created_at, m.store_id, m.channel,
               lag(m.created_at, 1) over w as prev_order_at,
               lag(m.created_at, 2) over w as prev2_order_at,
               m.customer_id
        from mapped m
        window w as (partition by m.customer_id, m.store_id order by m.created_at, m.id)
      )
      select s.id::text                                         as order_id,
             s.created_at                                       as created_at,
             s.store_id::text                                   as store_id,
             coalesce(st.pillar, 'other')::text                 as pillar,
             s.channel::text                                    as channel,
             round(coalesce(i.item_gross, 0), 2)::numeric(12,2) as item_gross,
             round(coalesce(sh.shipping, 0), 2)::numeric(12,2)  as shipping_charged,
             round(greatest(coalesce(i.item_gross, 0) + coalesce(sh.shipping, 0) - coalesce(sm.order_total, coalesce(i.item_gross, 0) + coalesce(sh.shipping, 0)), 0), 2)::numeric(12,2) as discounts,
             round(greatest(coalesce(r.refunded, 0) - case when d.won and d.status = 'refunded' then d.refund_amount_gbp else 0 end, 0), 2)::numeric(12,2) as refunds,
             (d.order_id is not null)                           as dice_rolled,
             coalesce(d.won, false)                             as dice_won,
             (case when d.won and coalesce(d.status, '') not in ('failed', 'void', 'canceled') then d.refund_amount_gbp else 0 end)::numeric(12,2) as dice_refund,
             (case when i.cogs_known then round(i.cogs, 2) end)::numeric(12,2) as cogs,
             coalesce(i.units, 0)::int                          as units,
             (s.customer_id is null or s.prev_order_at is null) as is_first_order,
             (case when s.customer_id is not null then s.prev_order_at end)::timestamptz  as prev_order_at,
             (case when s.customer_id is not null then s.prev2_order_at end)::timestamptz as prev2_order_at,
             false                                              as is_sample
      from seq s
      left join items i on i.order_id = s.id
      left join summary sm on sm.order_id = s.id
      left join ship sh on sh.order_id = s.id
      left join refunds r on r.order_id = s.id
      left join analytics.dice_rolls d on d.order_id = s.id
      left join analytics.stores st on st.store_id = s.store_id
      $v$,
      m,
      case when has_shipping then format(
        'os.order_id, sum(sm.amount) as shipping from %1$s.order_shipping os join o on o.id = os.order_id and o.version = os.version join %1$s.order_shipping_method sm on sm.id = os.shipping_method_id where os.deleted_at is null and sm.deleted_at is null group by os.order_id', m)
      else 'null::text as order_id, null::numeric as shipping where false' end,
      case when has_refunds then format(
        'opc.order_id, sum(r.amount) as refunded from %1$s.order_payment_collection opc join %1$s.payment p on p.payment_collection_id = opc.payment_collection_id join %1$s.refund r on r.payment_id = p.id where opc.deleted_at is null and p.deleted_at is null and r.deleted_at is null group by opc.order_id', m)
      else 'null::text as order_id, null::numeric as refunded where false' end);
    return next 'medusa_order_facts: real (' || m || ')' ||
      case when has_refunds then '' else ', refunds missing' end ||
      case when has_shipping then '' else ', shipping missing' end;
  else
    create or replace view analytics.medusa_order_facts as
    select null::text as order_id, null::timestamptz as created_at, null::text as store_id,
           null::text as pillar, null::text as channel, null::numeric(12,2) as item_gross,
           null::numeric(12,2) as shipping_charged, null::numeric(12,2) as discounts,
           null::numeric(12,2) as refunds, null::boolean as dice_rolled, null::boolean as dice_won,
           null::numeric(12,2) as dice_refund, null::numeric(12,2) as cogs, null::int as units,
           null::boolean as is_first_order, null::timestamptz as prev_order_at,
           null::timestamptz as prev2_order_at, false as is_sample
    where false;
    return next 'medusa_order_facts: stub (Medusa tables not found in schema ' || m || ')';
  end if;

  -- ------------------------------------------------------------ waitlist (A4) as counts only
  if analytics.has_columns(wl_tbl, array['id']) then
    wl_day := case
      when analytics.has_columns(wl_tbl, array['consented_at', 'created_at']) then 'coalesce(w.consented_at, w.created_at)'
      when analytics.has_columns(wl_tbl, array['consented_at']) then 'w.consented_at'
      when analytics.has_columns(wl_tbl, array['created_at']) then 'w.created_at'
      else null end;
    wl_store  := case when analytics.has_columns(wl_tbl, array['store_id']) then 'coalesce(w.store_id::text, ''sleep'')' else '''sleep''' end;
    wl_source := case when analytics.has_columns(wl_tbl, array['source']) then 'coalesce(nullif(w.source::text, ''''), ''unknown'')' else '''unknown''' end;
  end if;

  if wl_day is not null then
    execute format($v$
      create or replace view analytics.waitlist_daily as
      select (%1$s at time zone %2$L)::date as day, %3$s as store_id,
             analytics.pillar_of(%3$s) as pillar, %4$s as source,
             count(*)::int as signups, false as is_sample
      from %5$s w
      group by 1, 2, 3, 4
      union all
      select day, store_id, analytics.pillar_of(store_id), source, signups, true
      from analytics.sample_waitlist_daily
      $v$, wl_day, tz, wl_store, wl_source, wl_tbl);
    return next 'waitlist_daily: real (' || wl_tbl || ', counts only)';
  else
    create or replace view analytics.waitlist_daily as
    select day, store_id, analytics.pillar_of(store_id) as pillar, source, signups, true as is_sample
    from analytics.sample_waitlist_daily;
    return next 'waitlist_daily: stub (' || wl_tbl || ' not found; sample rows only)';
  end if;

  -- ------------------------------------------------------------ all orders (real + sample)
  create or replace view analytics.order_facts as
  select * from analytics.medusa_order_facts
  union all
  select order_id, created_at, store_id, pillar, channel, item_gross, shipping_charged, discounts,
         refunds, dice_rolled, dice_won, dice_refund, cogs, units, is_first_order, prev_order_at,
         prev2_order_at, is_sample
  from analytics.sample_order_facts;
  return next 'order_facts: medusa_order_facts + sample_order_facts';
end
$fn$;

select analytics.refresh_source_views();
