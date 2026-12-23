import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendDir = path.resolve(__dirname, '..');

test('Prisma schema, initial SQLite migration SQL, and standalone schema.sql stay in sync', () => {
  const schema = fs.readFileSync(path.join(backendDir, 'prisma/schema.prisma'), 'utf8');
  const migrationLock = fs.readFileSync(
    path.join(backendDir, 'prisma/migrations/migration_lock.toml'),
    'utf8'
  );
  const migrationSql = fs.readFileSync(
    path.join(backendDir, 'prisma/migrations/20261223161912_init/migration.sql'),
    'utf8'
  );
  const standaloneSql = fs.readFileSync(path.join(backendDir, 'sql/schema.sql'), 'utf8');

  assert.match(schema, /provider\s*=\s*"sqlite"/);
  assert.match(migrationLock, /provider\s*=\s*"sqlite"/);

  for (const model of ['model Admin', 'model Contact', 'model EmailNotification']) {
    assert.ok(schema.includes(model), `Prisma schema missing ${model}`);
  }

  const expectedTablesAndIndexes = [
    '"admins"',
    '"contacts"',
    '"email_notifications"',
    '"admins_email_key"',
    '"contacts_status_idx"',
    '"contacts_email_idx"',
    '"contacts_created_at_idx"',
    '"contacts_message_hash_created_at_idx"',
    '"email_notifications_contact_id_idx"',
    '"email_notifications_status_next_retry_at_idx"',
    '"email_notifications_created_at_idx"',
    'ON DELETE CASCADE',
  ];

  for (const token of expectedTablesAndIndexes) {
    assert.ok(migrationSql.includes(token), `migration.sql missing ${token}`);
    assert.ok(standaloneSql.includes(token), `sql/schema.sql missing ${token}`);
  }
});
