import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261207000147 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "tiktok_shop_order" drop constraint if exists "tiktok_shop_order_tiktok_order_id_unique";`);
    this.addSql(`alter table if exists "conversion_event" drop constraint if exists "conversion_event_order_id_platform_unique";`);
    this.addSql(`alter table if exists "channel_state" drop constraint if exists "channel_state_key_unique";`);
    this.addSql(`create table if not exists "channel_alert" ("id" text not null, "channel" text not null, "kind" text not null, "ref" text null, "message" text not null, "resolved" boolean not null default false, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "channel_alert_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_channel_alert_deleted_at" ON "channel_alert" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "channel_state" ("id" text not null, "key" text not null, "value" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "channel_state_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_channel_state_key_unique" ON "channel_state" ("key") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_channel_state_deleted_at" ON "channel_state" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "conversion_event" ("id" text not null, "order_id" text not null, "platform" text not null, "event_id" text not null, "state" text not null, "detail" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "conversion_event_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_conversion_event_deleted_at" ON "conversion_event" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_conversion_event_order_id_platform_unique" ON "conversion_event" ("order_id", "platform") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "tiktok_shop_order" ("id" text not null, "tiktok_order_id" text not null, "medusa_order_id" text null, "state" text not null default 'importing', "tiktok_status" text null, "hold_reason" text null, "tracking_pushed_at" timestamptz null, "tiktok_update_time" integer null, "refunds" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "tiktok_shop_order_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_tiktok_shop_order_tiktok_order_id_unique" ON "tiktok_shop_order" ("tiktok_order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tiktok_shop_order_deleted_at" ON "tiktok_shop_order" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "channel_alert" cascade;`);

    this.addSql(`drop table if exists "channel_state" cascade;`);

    this.addSql(`drop table if exists "conversion_event" cascade;`);

    this.addSql(`drop table if exists "tiktok_shop_order" cascade;`);
  }

}
