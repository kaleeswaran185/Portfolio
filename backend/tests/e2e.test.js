import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { setPrismaClientForTesting } from '../src/config/database.js';
import { createApp } from '../src/app.js';
import { ensureInitialAdmin } from '../src/services/adminService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDir = path.resolve(__dirname, '../../frontend');

function createE2EPrisma() {
  const admins = [];
  const contacts = [];
  const notifications = [];
  const notFoundError = () => {
    const err = new Error('Record not found.');
    err.code = 'P2025';
    return err;
  };
  return {
    async $connect() {},
    async $disconnect() {},
    async $queryRaw() {
      return [{ '?column?': 1 }];
    },
    admin: {
      async findUnique({ where }) {
        return admins.find((a) => a.email === where.email) || null;
      },
      async create({ data }) {
        const now = new Date();
        const row = { id: crypto.randomUUID(), createdAt: now, updatedAt: now, ...data };
        admins.push(row);
        return row;
      },
    },
    contact: {
      async findFirst({ where }) {
        return (
          contacts.find((c) => {
            if (where.messageHash && c.messageHash !== where.messageHash) return false;
            if (where.createdAt?.gte && c.createdAt < where.createdAt.gte) return false;
            return true;
          }) || null
        );
      },
      async create({ data, include }) {
        const now = new Date();
        const { notifications: nested, ...rest } = data;
        const contactRow = {
          id: crypto.randomUUID(),
          subject: 'Portfolio Inquiry',
          status: 'NEW',
          createdAt: now,
          updatedAt: now,
          ...rest,
        };
        contacts.push(contactRow);
        const notifRow = {
          id: crypto.randomUUID(),
          contactId: contactRow.id,
          status: 'PENDING',
          attempts: 0,
          lastError: null,
          sentAt: null,
          nextRetryAt: null,
          messageId: null,
          createdAt: now,
          updatedAt: now,
          ...(nested?.create || {}),
        };
        notifications.push(notifRow);
        return include?.notifications ? { ...contactRow, notifications: [notifRow] } : contactRow;
      },
      async findMany({ where = {}, skip = 0, take = 20 }) {
        return contacts
          .filter((c) => (!where.status ? true : c.status === where.status))
          .slice()
          .sort((a, b) => b.createdAt - a.createdAt)
          .slice(skip, skip + take)
          .map((c) => ({
            ...c,
            notifications: notifications.filter((n) => n.contactId === c.id),
          }));
      },
      async count({ where = {} } = {}) {
        return contacts.filter((c) => (!where.status ? true : c.status === where.status)).length;
      },
      async findUnique({ where }) {
        const row = contacts.find((c) => c.id === where.id);
        if (!row) return null;
        return { ...row, notifications: notifications.filter((n) => n.contactId === row.id) };
      },
      async update({ where, data }) {
        const row = contacts.find((c) => c.id === where.id);
        if (!row) throw notFoundError();
        Object.assign(row, data, { updatedAt: new Date() });
        return { ...row };
      },
      async delete({ where }) {
        const idx = contacts.findIndex((c) => c.id === where.id);
        if (idx === -1) throw notFoundError();
        const [removed] = contacts.splice(idx, 1);
        return removed;
      },
    },
    emailNotification: {
      async update({ where, data }) {
        const row = notifications.find((n) => n.id === where.id);
        if (!row) throw notFoundError();
        Object.assign(row, data, { updatedAt: new Date() });
        return { ...row };
      },
    },
  };
}

async function waitForHttp(url, timeoutMs = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry until timeout
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

test('End-to-end flow: built frontend/, CORS preflight, contact submission, SMTP, and admin CRUD', async () => {
  assert.ok(fs.existsSync(path.join(frontendDir, 'dist/index.html')), 'frontend/dist/index.html must exist before running E2E test');

  process.env.NODE_ENV = 'test';
  process.env.CORS_ORIGINS = 'http://localhost:4175';
  process.env.JWT_SECRET = 'e2e-jwt-secret-key-at-least-32-characters-long';
  process.env.ADMIN_EMAIL = 'admin@example.com';
  process.env.ADMIN_PASSWORD = 'StrongE2EPassword!123';
  process.env.SMTP_HOST = 'smtp.gmail.com';
  process.env.SMTP_PORT = '587';
  process.env.SMTP_SECURE = 'false';
  process.env.SMTP_USER = 'sender@gmail.com';
  process.env.SMTP_PASS = 'abcdefghijklmnop';
  process.env.CONTACT_SENDER_EMAIL = 'sender@gmail.com';
  process.env.CONTACT_RECEIVER_EMAIL = 'Kaleeswaran.m185@gmail.com';

  const prisma = createE2EPrisma();
  setPrismaClientForTesting(prisma, true);
  await ensureInitialAdmin({
    adminEmail: process.env.ADMIN_EMAIL,
    adminPassword: process.env.ADMIN_PASSWORD,
  });

  const sentEmails = [];
  const mockTransport = {
    async verify() {
      return true;
    },
    async sendMail(payload) {
      sentEmails.push(payload);
      return { messageId: '<e2e-msg@gmail.com>' };
    },
  };

  const app = createApp({ mailTransport: mockTransport, disableRateLimit: false });
  const backendServer = app.listen(0);
  const backendPort = backendServer.address().port;

  const viteBin = path.join(frontendDir, 'node_modules', 'vite', 'bin', 'vite.js');
  const vitePreview = spawn(process.execPath, [viteBin, 'preview', '--port', '4175', '--strictPort'], {
    cwd: frontendDir,
    stdio: 'ignore',
  });

  try {
    await waitForHttp('http://localhost:4175');
    await waitForHttp(`http://localhost:${backendPort}/api/health`);

    for (const asset of ['/', '/favicon.svg', '/Kaleeswaran_M_Resume.pdf', '/og-image.jpg']) {
      const res = await fetch(`http://localhost:4175${asset}`);
      assert.equal(res.status, 200, `Frontend asset ${asset} failed`);
    }

    const preflight = await fetch(`http://localhost:${backendPort}/api/contact`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:4175',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type',
      },
    });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), 'http://localhost:4175');

    const submitRes = await fetch(`http://localhost:${backendPort}/api/contact`, {
      method: 'POST',
      headers: {
        Origin: 'http://localhost:4175',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'E2E Tester',
        email: 'visitor@example.com',
        subject: 'E2E Portfolio Check',
        message: 'Testing complete frontend-to-backend contact workflow.',
        website: '',
      }),
    });
    assert.equal(submitRes.status, 201);
    const submitJson = await submitRes.json();
    assert.equal(submitJson.deliveryStatus, 'sent');
    assert.equal(sentEmails.length, 1);
    assert.equal(sentEmails[0].to, 'Kaleeswaran.m185@gmail.com');

    const loginRes = await fetch(`http://localhost:${backendPort}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@example.com', password: 'StrongE2EPassword!123' }),
    });
    assert.equal(loginRes.status, 200);
    const cookieHeader = loginRes.headers.get('set-cookie').split(';')[0];

    const diagRes = await fetch(`http://localhost:${backendPort}/api/health/email`, {
      headers: { Cookie: cookieHeader },
    });
    assert.equal(diagRes.status, 200);
    assert.equal((await diagRes.json()).verified, true);

    const contactId = submitJson.data.id;
    const patchRes = await fetch(`http://localhost:${backendPort}/api/contact/${contactId}`, {
      method: 'PATCH',
      headers: { Cookie: cookieHeader, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Replied' }),
    });
    assert.equal(patchRes.status, 200);
    assert.equal((await patchRes.json()).data.status, 'REPLIED');

    const delRes = await fetch(`http://localhost:${backendPort}/api/contact/${contactId}`, {
      method: 'DELETE',
      headers: { Cookie: cookieHeader },
    });
    assert.equal(delRes.status, 200);
  } finally {
    backendServer.close();
    vitePreview.kill();
  }
});
