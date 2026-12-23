import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import request from 'supertest';
import {
  classifyDatabaseError,
  connectDatabase,
  setPrismaClientForTesting,
} from '../src/config/database.js';
import {
  createMailTransport,
  formatSmtpConfigError,
  normalizeSmtpPassword,
  validateSmtpConfig,
  verifyMailTransport,
} from '../src/config/mailer.js';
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

function setValidSmtpEnv() {
  process.env.SMTP_HOST = 'smtp.gmail.com';
  process.env.SMTP_PORT = '587';
  process.env.SMTP_SECURE = 'false';
  process.env.SMTP_USER = 'sender@gmail.com';
  process.env.SMTP_PASS = 'abcdefghijklmnop';
  process.env.CONTACT_SENDER_EMAIL = 'sender@gmail.com';
  process.env.CONTACT_RECEIVER_EMAIL = 'receiver@gmail.com';
}

let mockPrisma;

test.before(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-jwt-secret-key-at-least-32-chars-long';
  process.env.ADMIN_EMAIL = 'admin@example.com';
  process.env.ADMIN_PASSWORD = 'StrongTestPassword!123';
  setValidSmtpEnv();

  mockPrisma = createInMemoryPrisma();
  setPrismaClientForTesting(mockPrisma, true);
  await ensureInitialAdmin({
    adminEmail: process.env.ADMIN_EMAIL,
    adminPassword: process.env.ADMIN_PASSWORD,
  });
});

test.beforeEach(() => {
  setValidSmtpEnv();
  setPrismaClientForTesting(mockPrisma, true);
  mockPrisma._reset();
});

test('SMTP config validation identifies missing, invalid, or placeholder variables and normalizes Gmail App Passwords', () => {
  const incomplete = validateSmtpConfig({
    host: 'smtp.gmail.com',
    rawPort: '587',
    port: 587,
    secure: false,
    user: 'user@gmail.com',
    pass: '',
    senderEmail: '',
    receiverEmail: 'receiver@gmail.com',
  });

  assert.equal(incomplete.valid, false);
  assert.deepEqual(incomplete.missingVars, ['SMTP_PASS', 'CONTACT_SENDER_EMAIL']);
  const msg = formatSmtpConfigError(incomplete);
  assert.match(msg, /SMTP_PASS/);
  assert.match(msg, /CONTACT_SENDER_EMAIL/);

  const placeholders = validateSmtpConfig({
    host: 'smtp.gmail.com',
    rawPort: '587',
    port: 587,
    secure: false,
    user: 'your-gmail-address@gmail.com',
    pass: 'your-google-app-password',
    senderEmail: 'your-gmail-address@gmail.com',
    receiverEmail: 'your-gmail-address@gmail.com',
  });
  assert.equal(placeholders.valid, false);
  assert.deepEqual(placeholders.invalidVars, [
    'SMTP_USER',
    'SMTP_PASS',
    'CONTACT_SENDER_EMAIL',
    'CONTACT_RECEIVER_EMAIL',
  ]);

  assert.equal(
    normalizeSmtpPassword('smtp.gmail.com', 'abcd efgh ijkl mnop'),
    'abcdefghijklmnop'
  );

  const valid = validateSmtpConfig({
    host: 'smtp.gmail.com',
    rawPort: '587',
    port: 587,
    secure: false,
    user: 'user@gmail.com',
    pass: 'abcd efgh ijkl mnop',
    senderEmail: 'user@gmail.com',
    receiverEmail: 'receiver@gmail.com',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.missingVars, []);

  const transport = createMailTransport({
    host: 'smtp.gmail.com',
    rawPort: '587',
    port: 587,
    secure: false,
    user: 'user@gmail.com',
    pass: 'abcd efgh ijkl mnop',
    senderEmail: 'user@gmail.com',
    receiverEmail: 'receiver@gmail.com',
  });
  assert.ok(transport);
  assert.equal(transport.options.port, 587);
  assert.equal(transport.options.secure, false);
  assert.equal(transport.options.requireTLS, true);
  assert.equal(transport.options.auth.pass, 'abcdefghijklmnop');
});

test('Database error classifier distinguishes P1000 auth failure, P1003 missing DB, P1001 unreachable, and placeholder password', async () => {
  assert.equal(
    classifyDatabaseError({ code: 'P1000', message: 'password authentication failed' }).category,
    'DB_AUTH_FAILED'
  );
  assert.equal(
    classifyDatabaseError({ code: 'P1003', message: 'database does not exist' }).category,
    'DB_NOT_FOUND'
  );
  assert.equal(
    classifyDatabaseError({ code: 'P1001', message: "Can't reach database server" }).category,
    'DB_UNREACHABLE'
  );

  await assert.rejects(
    () =>
      connectDatabase(
        'postgresql://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/kaleeswaran_portfolio?schema=public'
      ),
    /YOUR_POSTGRES_PASSWORD/
  );
});

test('GET /api/health and protected GET /api/health/email report verification and block unauthenticated access', async () => {
  const app = createApp({
    mailTransport: {
      async verify() {
        return true;
      },
    },
    disableRateLimit: true,
  });

  const publicHealth = await request(app).get('/api/health');
  assert.equal(publicHealth.status, 200);
  assert.equal(publicHealth.body.smtpConfigured, true);

  // Unauthenticated access to /api/health/email must be rejected
  const unauthDiag = await request(app).get('/api/health/email');
  assert.equal(unauthDiag.status, 401);

  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({
    email: 'admin@example.com',
    password: 'StrongTestPassword!123',
  });

  const diag = await agent.get('/api/health/email');
  assert.equal(diag.status, 200);
  assert.equal(diag.body.configured, true);
  assert.equal(diag.body.verified, true);
  assert.equal(diag.body.smtpHost, 'smtp.gmail.com');
  assert.equal(diag.body.smtpPort, 587);
  assert.equal(diag.body.errorCategory, null);
  assert.equal(JSON.stringify(diag.body).includes('abcdefghijklmnop'), false);
});

test('GET /api/health/email reports AUTH_FAILED and CONNECTION_FAILED categories cleanly', async () => {
  const authFailResult = await verifyMailTransport({
    async verify() {
      const err = new Error('Invalid credentials');
      err.code = 'EAUTH';
      err.responseCode = 535;
      throw err;
    },
  });
  assert.equal(authFailResult.verified, false);
  assert.equal(authFailResult.errorCategory, 'AUTH_FAILED');

  const connFailApp = createApp({
    mailTransport: {
      async verify() {
        const err = new Error('connect ECONNREFUSED');
        err.code = 'ECONNREFUSED';
        throw err;
      },
    },
    disableRateLimit: true,
  });

  const agent = request.agent(connFailApp);
  await agent.post('/api/auth/login').send({
    email: 'admin@example.com',
    password: 'StrongTestPassword!123',
  });

  const diag = await agent.get('/api/health/email');
  assert.equal(diag.status, 503);
  assert.equal(diag.body.configured, true);
  assert.equal(diag.body.verified, false);
  assert.equal(diag.body.errorCategory, 'CONNECTION_FAILED');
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
      return { messageId: '<test-msg-id@gmail.com>' };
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
  assert.match(email.from, /sender@gmail\.com/);
  assert.equal(email.to, 'receiver@gmail.com');
  assert.equal(email.replyTo.address, 'john@example.com');
  assert.ok(!email.replyTo.name.includes('<') && !email.replyTo.name.includes('>'));
  assert.ok(!email.html.includes('<script>'));
  assert.ok(email.html.includes('&lt;script&gt;'));

  const saved = await mockPrisma.contact.findUnique({ where: { id: res.body.data.id } });
  assert.equal(saved.notifications[0].status, 'SENT');
  assert.equal(saved.notifications[0].messageId, '<test-msg-id@gmail.com>');
});

test('POST /api/contact preserves message when SMTP variables are missing', async () => {
  delete process.env.SMTP_PASS;
  const app = createApp({ disableRateLimit: true });

  const res = await request(app).post('/api/contact').send({
    name: 'Config Test',
    email: 'config@example.com',
    subject: 'Missing SMTP Env',
    message: 'Testing message persistence when SMTP_PASS is missing.',
  });

  assert.equal(res.status, 202);
  assert.equal(res.body.deliveryStatus, 'pending');

  const saved = await mockPrisma.contact.findUnique({ where: { id: res.body.data.id } });
  assert.equal(saved.notifications[0].status, 'PENDING');
  assert.match(saved.notifications[0].lastError, /SMTP_PASS/);
});

test('POST /api/contact handles invalid recipient, SMTP failure, and retry after SMTP recovery', async () => {
  const invalidRecipientTransport = {
    async sendMail() {
      const err = new Error('550 5.1.1 User unknown');
      err.code = 'EENVELOPE';
      err.responseCode = 550;
      throw err;
    },
  };

  const app = createApp({ mailTransport: invalidRecipientTransport, disableRateLimit: true });
  const res = await request(app).post('/api/contact').send({
    name: 'Alice',
    email: 'alice@example.com',
    subject: 'Project Inquiry',
    message: 'Interested in collaborating on a RAG application.',
  });

  assert.equal(res.status, 202);
  assert.equal(res.body.deliveryStatus, 'pending');

  const saved = await mockPrisma.contact.findUnique({ where: { id: res.body.data.id } });
  assert.equal(saved.notifications[0].status, 'PENDING');
  assert.match(saved.notifications[0].lastError, /rejected the recipient/);

  // Simulate SMTP recovery -> retry succeeds and updates notification to SENT
  await mockPrisma.emailNotification.update({
    where: { id: saved.notifications[0].id },
    data: { nextRetryAt: new Date(Date.now() - 1000) },
  });

  const recoveredResults = await processPendingEmailRetries({
    transport: {
      async sendMail() {
        return { messageId: '<recovered@gmail.com>' };
      },
    },
    maxRetries: 3,
  });

  assert.equal(recoveredResults.length, 1);
  assert.equal(recoveredResults[0].sent, true);

  const afterRecovery = await mockPrisma.contact.findUnique({ where: { id: saved.id } });
  assert.equal(afterRecovery.notifications[0].status, 'SENT');
  assert.equal(afterRecovery.notifications[0].messageId, '<recovered@gmail.com>');
  assert.equal(afterRecovery.notifications[0].lastError, null);
});

test('POST /api/contact stops retrying indefinitely after maxRetries on persistent SMTP auth failure', async () => {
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
    name: 'Bob',
    email: 'bob@example.com',
    subject: 'Retry Cap',
    message: 'Verifying bounded retry cap on persistent auth failure.',
  });

  assert.equal(res.status, 202);
  const saved = await mockPrisma.contact.findUnique({ where: { id: res.body.data.id } });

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

test('POST /api/contact blocks duplicate submissions within 5 minutes and enforces rate limit', async () => {
  const fakeTransport = {
    async sendMail() {
      return { messageId: '<rl@gmail.com>' };
    },
  };
  const app = createApp({ mailTransport: fakeTransport, disableRateLimit: false });

  const payload = {
    name: 'Recruiter',
    email: 'recruiter@example.com',
    subject: 'Interview',
    message: 'We would like to schedule an introductory call with you.',
  };

  const first = await request(app).post('/api/contact').send(payload);
  assert.equal(first.status, 201);

  const dup = await request(app).post('/api/contact').send(payload);
  assert.equal(dup.status, 409);

  for (let i = 0; i < 6; i += 1) {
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
      return { messageId: '<admin@gmail.com>' };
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

  const list = await agent.get('/api/contact');
  assert.equal(list.status, 200);
  assert.equal(list.body.data.length, 1);

  const updated = await agent.patch(`/api/contact/${contactId}`).send({ status: 'Replied' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.status, 'REPLIED');

  const deleted = await agent.delete(`/api/contact/${contactId}`);
  assert.equal(deleted.status, 200);
  assert.equal(await mockPrisma.contact.count(), 0);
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
