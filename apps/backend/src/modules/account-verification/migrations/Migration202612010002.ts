import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration202612010002 extends Migration {
  async up(): Promise<void> {
    this.addSql(`
      create table if not exists "customer_email_verification" (
        "id" text not null,
        "customer_id" text not null,
        "email" text not null,
        "token_hash" text not null,
        "expires_at" timestamptz not null,
        "verified_at" timestamptz null,
        "last_sent_at" timestamptz not null,
        "created_at" timestamptz not null default now(),
        "updated_at" timestamptz not null default now(),
        "deleted_at" timestamptz null,
        constraint "customer_email_verification_pkey" primary key ("id")
      );
    `)
    this.addSql(`
      create unique index if not exists "IDX_customer_email_verification_customer_unique"
      on "customer_email_verification" ("customer_id")
      where deleted_at is null;
    `)
    this.addSql(`
      create unique index if not exists "IDX_customer_email_verification_token_unique"
      on "customer_email_verification" ("token_hash")
      where deleted_at is null;
    `)
  }

  async down(): Promise<void> {
    this.addSql(`drop table if exists "customer_email_verification" cascade;`)
  }
}
