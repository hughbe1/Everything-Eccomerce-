import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261207000105 extends Migration {

  // Hand-edited after generation: the order_id unique index covers soft-deleted rows too (no
  // second roll after a delete), and the roll must be 1 to 6.
  override async up(): Promise<void> {
    this.addSql(`alter table if exists "dice_roll" drop constraint if exists "dice_roll_order_id_unique";`);
    this.addSql(`create table if not exists "dice_roll" ("id" text not null, "order_id" text not null, "sales_channel_id" text null, "roll" integer not null, "won" boolean not null, "status" text check ("status" in ('no_win', 'refund_pending', 'refunded')) not null, "currency_code" text not null, "refund_amount" numeric null, "refund_id" text null, "refunded_at" timestamptz null, "refund_attempts" integer not null default 0, "last_error" text null, "forced" boolean not null default false, "raw_refund_amount" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "dice_roll_pkey" primary key ("id"), constraint "dice_roll_roll_check" check ("roll" between 1 and 6));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_dice_roll_order_id_unique" ON "dice_roll" ("order_id");`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_dice_roll_deleted_at" ON "dice_roll" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "dice_roll" cascade;`);
  }

}
