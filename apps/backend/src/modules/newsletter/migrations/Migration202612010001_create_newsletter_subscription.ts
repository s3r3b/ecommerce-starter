import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration202612010001 extends Migration {
  async up(): Promise<void> {
    this.addSql(`
      create table if not exists "newsletter_subscription" (
        "id" text not null,
        "email" text not null,
        "status" text check ("status" in ('subscribed', 'unsubscribed')) not null default 'subscribed',
        "consent_given" boolean not null default true,
        "consented_at" timestamptz not null,
        "unsubscribed_at" timestamptz null,
        "unsubscribe_token" text not null,
        "source" text not null default 'storefront_footer',
        "created_at" timestamptz not null default now(),
        "updated_at" timestamptz not null default now(),
        "deleted_at" timestamptz null,
        constraint "newsletter_subscription_pkey" primary key ("id")
      );
    `)

    this.addSql(`
      create unique index if not exists "IDX_newsletter_subscription_email_unique"
      on "newsletter_subscription" ("email")
      where deleted_at is null;
    `)

    this.addSql(`
      create unique index if not exists "IDX_newsletter_subscription_token_unique"
      on "newsletter_subscription" ("unsubscribe_token")
      where deleted_at is null;
    `)

    this.addSql(`
      create index if not exists "IDX_newsletter_subscription_deleted_at"
      on "newsletter_subscription" ("deleted_at");
    `)
  }

  async down(): Promise<void> {
    this.addSql(`drop table if exists "newsletter_subscription" cascade;`)
  }
}
