import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261218125416 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "district_delivery_charge" ("id" text not null, "name" text not null, "charge" real null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "district_delivery_charge_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_district_delivery_charge_name" ON "district_delivery_charge" ("name") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_district_delivery_charge_deleted_at" ON "district_delivery_charge" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "district_delivery_charge" cascade;`);
  }

}
