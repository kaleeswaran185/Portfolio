import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import request from 'supertest';
import { setPrismaClientForTesting } from '../src/config/database.js';
import { createApp } from '../src/app.js';
import { ensureInitialAdmin } from '../src/services/adminService.js';
import { processPendingEmailRetries } from '../src/services/emailService.js';

function createInMemoryPrisma() {
  const admins = [];
  const contacts = [];
  const notifications = [];

  const notFoundError = () => {
    const err = new Error('Record to update or delete does not exist.');
    err.code = 'P2025';
    return err;
  };

  return {
    _reset() {
      contacts.length = 0;
      notifications.length = 0;
    },
    _contacts: contacts,
    _notifications: notifications,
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
        const { notifications: nestedNotifs, ...rest } = data;
        const contactRow = {
          id: crypto.randomUUID(),
          subject: 'Portfolio Inquiry',
          status: 'NEW',
          ipAddress: null,
          userAgent: null,
          createdAt: now,
          updatedAt: now,
          ...rest,
        };
        contacts.push(contactRow);

        const createdNotifications = [];
        if (nestedNotifs?.create) {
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
            ...nestedNotifs.create,
          };
          notifications.push(notifRow);
          createdNotifications.push(notifRow);
        }

        return include?.notifications
          ? { ...contactRow, notifications: createdNotifications }
          : contactRow;
      },
      async findMany({ where = {}, skip = 0, take = 20 }) {
        return contacts
          .filter((c) => (!where.status ? true : c.status === where.status))
          .slice()
          .sort((a, b) => b.createdAt - a.createdAt)
          .slice(skip, skip + take)
          .map((c) => ({
            ...c,
            notifications: notifications
              .filter((n) => n.contactId === c.id)
              .sort((a, b) => b.createdAt - a.createdAt)
              .slice(0, 1),
          }));
      },
      async count({ where = {} } = {}) {
        return contacts.filter((c) => (!where.status ? true : c.status === where.status)).length;
      },
      async findUnique({ where }) {
        const row = contacts.find((c) => c.id === where.id);
        if (!row) return null;
        return {
          ...row,
          notifications: notifications
            .filter((n) => n.contactId === row.id)
            .sort((a, b) => b.createdAt - a.createdAt),
        };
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
        for (let i = notifications.length - 1; i >= 0; i -= 1) {
          if (notifications[i].contactId === where.id) notifications.splice(i, 1);
        }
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
      async findMany({ where, include, take = 10 }) {
        const due = notifications
          .filter((n) => {
            if (where.status && n.status !== where.status) return false;
            if (where.attempts?.lt !== undefined && !(n.attempts < where.attempts.lt)) return false;
            if (where.OR) {
              const ok = where.OR.some((clause) => {
                if (clause.nextRetryAt === null) return n.nextRetryAt === null;
                if (clause.nextRetryAt?.lte) return n.nextRetryAt && n.nextRetryAt <= clause.nextRetryAt.lte;
                return false;
              });
              if (!ok) return false;
            }
            return true;
          })
          .sort((a, b) => a.createdAt - b.createdAt)
          .slice(0, take);

        return due.map((n) => ({
          ...n,
          ...(include?.contact
            ? { contact: contacts.find((c) => c.id === n.contactId) || null }
            : {}),
        }));
      },
    },
  };
}

let mockPrisma;

test.before(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-jwt-secret-key-at-least-32-chars-long';
  process.env.ADMIN_EMAIL = 'admin@example.com';
  process.env.ADMIN_PASSWORD = 'StrongTestPassword!123';
  process.env.SMTP_HOST = 'smtp.example.com';
  process.env.SMTP_PORT = '465';
  process.env.SMTP_SECURE = 'true';
  process.env.SMTP_USER = 'sender@example.com';
  process.env.SMTP_PASS = 'app-password-placeholder';
  process.env.CONTACT_SENDER_EMAIL = 'sender@example.com';
  process.env.CONTACT_RECEIVER_EMAIL = 'receiver@example.com';

  mockPrisma = createInMemoryPrisma();
  setPrismaClientForTesting(mockPrisma, true);
  await ensureInitialAdmin({
    adminEmail: process.env.ADMIN_EMAIL,
    adminPassword: process.env.ADMIN_PASSWORD,
  });
});

test.beforeEach(() => {
  setPrismaClientForTesting(mockPrisma, true);
  mockPrisma._reset();
});

test('GET /api/health returns 200 when database is connected', async () => {
  const app = createApp({ disableRateLimit: true });
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.database, 'connected');
});

test('POST /api/contact validates inputs, rejects invalid email, missing fields, oversized message, and honeypot', async () => {
  const app = createApp({ disableRateLimit: true });

  const missing = await request(app).post('/api/contact').send({ name: 'A' });
  assert.equal(missing.status, 400);
  assert.equal(missing.body.success, false);

  const badEmail = await request(app).post('/api/contact').send({
    name: 'John Doe',
    email: 'not-an-email',
    subject: 'Test',
    message: 'This is a valid length message.',
  });
  assert.equal(badEmail.status, 400);

  const oversized = await request(app).post('/api/contact').send({
    name: 'John Doe',
    email: 'john@example.com',
    subject: 'Test',
    message: 'x'.repeat(3005),
  });
  assert.equal(oversized.status, 400);

  const honeypot = await request(app).post('/api/contact').send({
    name: 'Spam Bot',
    email: 'bot@example.com',
    subject: 'Spam',
    message: 'Buy crypto now from this link!',
    website: 'https://spam.example.com',
  });
  assert.equal(honeypot.status, 400);
  assert.equal(await mockPrisma.contact.count(), 0);
});

test('POST /api/contact saves message, escapes HTML, sets replyTo, and confirms SMTP acceptance', async () => {
  const sentPayloads = [];
  const fakeTransport = {
    async sendMail(payload) {
      sentPayloads.push(payload);
      return { messageId: '<test-msg-id@example.com>' };
    },
  };

  const app = createApp({ mailTransport: fakeTransport, disableRateLimit: true });

  const res = await request(app).post('/api/contact').send({
    name: 'John <script>alert(1)</script>',
    email: 'john@example.com',
    subject: 'Job Opportunity',
    message: 'Hello <b>Kaleeswaran</b>, would love to discuss an AI engineering role.',
  });

  assert.equal(res.status, 201);
  assert.equal(res.body.success, true);
  assert.equal(res.body.deliveryStatus, 'sent');
  assert.equal(sentPayloads.length, 1);

  const email = sentPayloads[0];
  assert.match(email.from, /sender@example\.com/);
  assert.equal(email.to, 'receiver@example.com');
  assert.match(email.replyTo, /john@example\.com/);
  assert.ok(!email.html.includes('<script>'));
  assert.ok(email.html.includes('&lt;script&gt;'));

  const saved = await mockPrisma.contact.findUnique({ where: { id: res.body.data.id } });
  assert.equal(saved.notifications[0].status, 'SENT');
  assert.equal(saved.notifications[0].messageId, '<test-msg-id@example.com>');
});

test('POST /api/contact blocks duplicate submissions within 5 minutes', async () => {
  const fakeTransport = {
    async sendMail() {
      return { messageId: '<dup-test@example.com>' };
    },
  };
  const app = createApp({ mailTransport: fakeTransport, disableRateLimit: true });
  const payload = {
    name: 'Recruiter',
    email: 'recruiter@example.com',
    subject: 'Interview',
    message: 'We would like to schedule an introductory call with you.',
  };

  const first = await request(app).post('/api/contact').send(payload);
  assert.equal(first.status, 201);

  const second = await request(app).post('/api/contact').send(payload);
  assert.equal(second.status, 409);
  assert.equal(second.body.success, false);
});

test('POST /api/contact preserves message as pending on SMTP auth failure and handles bounded retries', async () => {
  const failingTransport = {
    async sendMail() {
      const err = new Error('Invalid login');
      err.code = 'EAUTH';
      err.responseCode = 535;
      throw err;
    },
  };

  const app = createApp({ mailTransport: failingTransport, disableRateLimit: true });
  const res = await request(app).post('/api/contact').send({
    name: 'Alice',
    email: 'alice@example.com',
    subject: 'Project Inquiry',
    message: 'Interested in collaborating on a RAG application.',
  });

  assert.equal(res.status, 202);
  assert.equal(res.body.success, true);
  assert.equal(res.body.deliveryStatus, 'pending');

  const saved = await mockPrisma.contact.findUnique({ where: { id: res.body.data.id } });
  assert.equal(saved.notifications[0].status, 'PENDING');
  assert.equal(saved.notifications[0].attempts, 1);
  assert.match(saved.notifications[0].lastError, /SMTP authentication failed/);

  await mockPrisma.emailNotification.update({
    where: { id: saved.notifications[0].id },
    data: { nextRetryAt: new Date(Date.now() - 1000) },
  });

  await processPendingEmailRetries({ transport: failingTransport, maxRetries: 2, baseDelayMs: 100 });
  const afterMax = await mockPrisma.contact.findUnique({ where: { id: saved.id } });
  assert.equal(afterMax.notifications[0].attempts, 2);
  assert.equal(afterMax.notifications[0].status, 'FAILED');
  assert.equal(afterMax.notifications[0].nextRetryAt, null);

  const thirdSweep = await processPendingEmailRetries({ transport: failingTransport, maxRetries: 2 });
  assert.equal(thirdSweep.length, 0);
});

test('POST /api/contact enforces rate limiting when enabled', async () => {
  const fakeTransport = {
    async sendMail() {
      return { messageId: '<rl@example.com>' };
    },
  };
  const app = createApp({ mailTransport: fakeTransport, disableRateLimit: false });

  for (let i = 0; i < 8; i += 1) {
    const res = await request(app).post('/api/contact').send({
      name: `Visitor ${i}`,
      email: `visitor${i}@example.com`,
      subject: `Subject ${i}`,
      message: `Unique contact message number ${i} for rate limiter check.`,
    });
    assert.equal(res.status, 201);
  }

  const blocked = await request(app).post('/api/contact').send({
    name: 'Visitor 9',
    email: 'visitor9@example.com',
    subject: 'Subject 9',
    message: 'Ninth message should trigger contact rate limiter.',
  });
  assert.equal(blocked.status, 429);
});

test('Admin auth protects contact CRUD endpoints and allows authenticated workflow', async () => {
  const fakeTransport = {
    async sendMail() {
      return { messageId: '<admin@example.com>' };
    },
  };
  const app = createApp({ mailTransport: fakeTransport, disableRateLimit: true });

  const submitted = await request(app).post('/api/contact').send({
    name: 'Hiring Manager',
    email: 'manager@example.com',
    subject: 'Frontend Role',
    message: 'Please share your availability for an interview this week.',
  });
  const contactId = submitted.body.data.id;

  const unauthList = await request(app).get('/api/contact');
  assert.equal(unauthList.status, 401);

  const badLogin = await request(app).post('/api/auth/login').send({
    email: 'admin@example.com',
    password: 'WrongPassword123',
  });
  assert.equal(badLogin.status, 401);

  const agent = request.agent(app);
  const login = await agent.post('/api/auth/login').send({
    email: 'admin@example.com',
    password: 'StrongTestPassword!123',
  });
  assert.equal(login.status, 200);
  assert.equal(login.body.success, true);

  const me = await agent.get('/api/auth/me');
  assert.equal(me.status, 200);
  assert.equal(me.body.admin.email, 'admin@example.com');

  const list = await agent.get('/api/contact');
  assert.equal(list.status, 200);
  assert.equal(list.body.data.length, 1);

  const detail = await agent.get(`/api/contact/${contactId}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.body.data.status, 'NEW');

  const updated = await agent.patch(`/api/contact/${contactId}`).send({ status: 'Replied' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.status, 'REPLIED');

  const deleted = await agent.delete(`/api/contact/${contactId}`);
  assert.equal(deleted.status, 200);
  assert.equal(await mockPrisma.contact.count(), 0);

  const logout = await agent.post('/api/auth/logout');
  assert.equal(logout.status, 200);

  const afterLogout = await agent.get('/api/contact');
  assert.equal(afterLogout.status, 401);
});

test('POST /api/contact returns 503 when database is disconnected', async () => {
  const app = createApp({ disableRateLimit: true });
  setPrismaClientForTesting(
    {
      async $queryRaw() {
        throw new Error('Connection refused');
      },
      async $disconnect() {},
    },
    false
  );

  const res = await request(app).post('/api/contact').send({
    name: 'Offline Test',
    email: 'offline@example.com',
    subject: 'DB Down',
    message: 'Testing behavior when PostgreSQL is disconnected.',
  });
  assert.equal(res.status, 503);
  assert.equal(res.body.deliveryStatus, 'failed');

  const health = await request(app).get('/api/health');
  assert.equal(health.status, 503);
  assert.equal(health.body.database, 'disconnected');
});
