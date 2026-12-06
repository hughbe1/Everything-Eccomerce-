-- DESIGN ONLY. Not a migration, not applied, not wired to anything.
-- For the Ritual store (D-021: matcha-style consumable + subscription), once food compliance is
-- costed and Medusa has a subscription module or app. Kept here so the analytics shape is agreed early.
-- When it becomes real: copy into the next numbered migration and add a guarded source view over
-- whatever table the subscription module creates (same pattern as 0004).
--
-- Privacy: like every analytics table, no customer id, email or address. A subscription is
-- identified by the subscription module's own id (an id of a contract, not of a person).

create table if not exists analytics.subscriptions (
  subscription_id      text primary key,          -- id from the subscription module
  store_id             text not null references analytics.stores (store_id),   -- 'ritual'
  pillar               text not null,             -- 'ritual'
  channel              text not null check (channel in ('web', 'meta', 'tiktok_shop')),
  product              text not null,
  plan_interval        text not null check (plan_interval in ('week', 'month')),
  interval_count       smallint not null default 1, -- every N intervals
  price_gbp            numeric(10,2) not null,     -- per delivery, VAT-inclusive
  started_at           timestamptz not null,
  first_order_id       text,                      -- Medusa order that started it
  status               text not null check (status in ('active', 'paused', 'cancelled', 'payment_failed')),
  paused_at            timestamptz,
  cancelled_at         timestamptz,
  cancel_reason        text,                      -- picked from a fixed list, no free text (free text can hold personal data)
  orders_delivered     integer not null default 0,
  revenue_to_date_gbp  numeric(12,2) not null default 0,
  is_sample            boolean not null default false
);

-- KPIs it would feed (formulas to add to knowledge/08 §2 when Ritual starts):
--   Active subscribers      = count(status = 'active') at period end
--   Monthly churn           = cancelled in month ÷ active at month start
--   MRR                     = sum over active of price × deliveries per month
--   Subscriber LTV          = average revenue_to_date of cancelled subscriptions (≥ 10 of them, privacy.md §3)
--   Subscribe-and-save share = subscription first orders ÷ all Ritual orders
-- Benchmarks it could export (≥ 10 subscriptions per group): churn by month of tenure, by pillar.
