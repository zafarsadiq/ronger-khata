import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261214053229 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "pricing_rule" ("id" text not null, "category_id" text null, "rate_per_sq_in" real null, "tiers" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "pricing_rule_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_pricing_rule_category_id" ON "pricing_rule" ("category_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_pricing_rule_deleted_at" ON "pricing_rule" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "sticker_option" ("id" text not null, "category_id" text null, "kind" text check ("kind" in ('shape', 'cut', 'finish', 'backing')) not null, "code" text not null, "label_en" text not null, "label_bn" text not null, "surcharge_pct" real not null default 0, "position" integer not null default 0, "is_default" boolean not null default false, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "sticker_option_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_sticker_option_category_id" ON "sticker_option" ("category_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_sticker_option_deleted_at" ON "sticker_option" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`drop table if exists "pricing_tier" cascade;`);

    this.addSql(`alter table if exists "proof_request" add column if not exists "options" jsonb null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`create table if not exists "pricing_tier" ("id" text not null, "product_type" text not null, "min_area" real not null, "max_area" real not null, "price" real not null, "position" integer not null default 0, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "pricing_tier_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_pricing_tier_product_type" ON "pricing_tier" ("product_type") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_pricing_tier_deleted_at" ON "pricing_tier" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`drop table if exists "pricing_rule" cascade;`);

    this.addSql(`drop table if exists "sticker_option" cascade;`);

    this.addSql(`alter table if exists "proof_request" drop column if exists "options";`);
  }

}
