import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration202612010003 extends Migration {
  async up(): Promise<void> {
    this.addSql(`
      alter table "customer_email_verification"
      alter column "token_hash" drop not null;
    `)
    this.addSql(`
      create table if not exists "customer_email_verification_ip_rate_limit" (
        "id" text not null,
        "ip_hash" text not null,
        "window_started_at" timestamptz not null,
        "request_count" integer not null,
        "created_at" timestamptz not null default now(),
        "updated_at" timestamptz not null default now(),
        constraint "customer_email_verification_ip_rate_limit_pkey" primary key ("id")
      );
    `)
    this.addSql(`
      create unique index if not exists "IDX_customer_email_verification_ip_rate_limit_ip_unique"
      on "customer_email_verification_ip_rate_limit" ("ip_hash");
    `)
    this.addSql(`
      create index if not exists "IDX_customer_email_verification_ip_rate_limit_window"
      on "customer_email_verification_ip_rate_limit" ("window_started_at");
    `)
  }

  async down(): Promise<void> {
    this.addSql(`drop table if exists "customer_email_verification_ip_rate_limit" cascade;`)
    this.addSql(`
      update "customer_email_verification"
      set "token_hash" = 'revoked:' || "id"
      where "token_hash" is null and "verified_at" is not null;
    `)
    this.addSql(`
      alter table "customer_email_verification"
      alter column "token_hash" set not null;
    `)
  }
}
