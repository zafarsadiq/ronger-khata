import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261213092903 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "pricing_tier" ("id" text not null, "product_type" text not null, "min_area" real not null, "max_area" real not null, "price" real not null, "position" integer not null default 0, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "pricing_tier_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_pricing_tier_product_type" ON "pricing_tier" ("product_type") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_pricing_tier_deleted_at" ON "pricing_tier" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "proof" ("id" text not null, "proof_request_id" text not null, "cart_id" text not null, "line_item_id" text not null, "customer_id" text not null, "version" integer not null default 1, "file_key" text not null, "is_latest" boolean not null default true, "status" text check ("status" in ('proof_ready', 'changes_requested', 'approved', 'superseded')) not null default 'proof_ready', "approved_at" timestamptz null, "approved_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "proof_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_proof_proof_request_id" ON "proof" ("proof_request_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_proof_cart_id" ON "proof" ("cart_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_proof_line_item_id" ON "proof" ("line_item_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_proof_customer_id" ON "proof" ("customer_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_proof_deleted_at" ON "proof" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "proof_message" ("id" text not null, "proof_request_id" text not null, "proof_id" text null, "author_type" text check ("author_type" in ('customer', 'staff')) not null, "author_id" text not null, "body" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "proof_message_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_proof_message_proof_request_id" ON "proof_message" ("proof_request_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_proof_message_deleted_at" ON "proof_message" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "proof_request" ("id" text not null, "cart_id" text not null, "order_id" text null, "line_item_id" text null, "customer_id" text not null, "product_type" text not null, "width_in" real not null, "height_in" real not null, "quantity" integer not null, "quoted_total" real not null, "artwork_key" text not null, "artwork_filename" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "proof_request_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_proof_request_cart_id" ON "proof_request" ("cart_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_proof_request_customer_id" ON "proof_request" ("customer_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_proof_request_deleted_at" ON "proof_request" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "sticker_audit_log" ("id" text not null, "entity" text not null, "entity_id" text not null, "action" text not null, "actor_id" text not null, "data" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "sticker_audit_log_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_sticker_audit_log_entity" ON "sticker_audit_log" ("entity") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_sticker_audit_log_entity_id" ON "sticker_audit_log" ("entity_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_sticker_audit_log_deleted_at" ON "sticker_audit_log" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "pricing_tier" cascade;`);

    this.addSql(`drop table if exists "proof" cascade;`);

    this.addSql(`drop table if exists "proof_message" cascade;`);

    this.addSql(`drop table if exists "proof_request" cascade;`);

    this.addSql(`drop table if exists "sticker_audit_log" cascade;`);
  }

}
