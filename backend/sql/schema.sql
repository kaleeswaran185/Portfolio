-- Standalone SQLite schema for Kaleeswaran M Portfolio
-- Matches backend/prisma/schema.prisma and backend/prisma/migrations/20261223161912_init/migration.sql

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS "admins" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "contacts" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "subject" TEXT NOT NULL DEFAULT 'Portfolio Inquiry',
    "message" TEXT NOT NULL,
    "message_hash" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "email_notifications" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "contact_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "last_error" TEXT,
    "sent_at" DATETIME,
    "next_retry_at" DATETIME,
    "message_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "email_notifications_contact_id_fkey"
        FOREIGN KEY ("contact_id") REFERENCES "contacts" ("id")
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
