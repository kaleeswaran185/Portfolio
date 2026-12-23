-- Standalone PostgreSQL schema for Kaleeswaran M Portfolio
-- Matches backend/prisma/schema.prisma and backend/prisma/migrations/20261222000000_init/migration.sql

CREATE SCHEMA IF NOT EXISTS "public";

DO $$ BEGIN
  CREATE TYPE "ContactStatus" AS ENUM ('NEW', 'READ', 'REPLIED', 'ARCHIVED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "EmailNotificationStatus" AS ENUM ('PENDING', 'SENT', 'FAILED');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "admins" (
  "id" TEXT NOT NULL,
  "email" VARCHAR(160) NOT NULL,
  "password_hash" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "admins_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "contacts" (
  "id" TEXT NOT NULL,
  "name" VARCHAR(100) NOT NULL,
  "email" VARCHAR(160) NOT NULL,
  "subject" VARCHAR(150) NOT NULL DEFAULT 'Portfolio Inquiry',
  "message" TEXT NOT NULL,
  "message_hash" VARCHAR(64) NOT NULL,
  "status" "ContactStatus" NOT NULL DEFAULT 'NEW',
  "ip_address" VARCHAR(64),
  "user_agent" VARCHAR(300),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "contacts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "email_notifications" (
  "id" TEXT NOT NULL,
  "contact_id" TEXT NOT NULL,
  "status" "EmailNotificationStatus" NOT NULL DEFAULT 'PENDING',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "last_error" VARCHAR(300),
  "sent_at" TIMESTAMP(3),
  "next_retry_at" TIMESTAMP(3),
  "message_id" VARCHAR(255),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "email_notifications_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "email_notifications_contact_id_fkey"
    FOREIGN KEY ("contact_id") REFERENCES "contacts"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "admins_email_key" ON "admins"("email");
CREATE INDEX IF NOT EXISTS "contacts_status_idx" ON "contacts"("status");
CREATE INDEX IF NOT EXISTS "contacts_email_idx" ON "contacts"("email");
CREATE INDEX IF NOT EXISTS "contacts_created_at_idx" ON "contacts"("created_at" DESC);
CREATE INDEX IF NOT EXISTS "contacts_message_hash_created_at_idx" ON "contacts"("message_hash", "created_at");
CREATE INDEX IF NOT EXISTS "email_notifications_contact_id_idx" ON "email_notifications"("contact_id");
CREATE INDEX IF NOT EXISTS "email_notifications_status_next_retry_at_idx" ON "email_notifications"("status", "next_retry_at");
CREATE INDEX IF NOT EXISTS "email_notifications_created_at_idx" ON "email_notifications"("created_at" DESC);
