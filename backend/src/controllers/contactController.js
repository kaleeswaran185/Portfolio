import crypto from 'node:crypto';
import { getDatabaseStatus, getPrismaClient } from '../config/database.js';
import { sendContactNotification } from '../services/emailService.js';
import { logger } from '../utils/logger.js';

const DUPLICATE_WINDOW_MS = 5 * 60 * 1000;

function computeMessageHash(email, subject, message) {
  return crypto
    .createHash('sha256')
    .update(`${email.toLowerCase()}|${subject.trim().toLowerCase()}|${message.trim()}`)
    .digest('hex');
}

const DB_UNAVAILABLE_RESPONSE = {
  success: false,
  deliveryStatus: 'failed',
  message: 'Database service is temporarily unavailable. Please try again shortly.',
};

function ensureDbConnected(res) {
  if (getDatabaseStatus() !== 'connected') {
    res.status(503).json(DB_UNAVAILABLE_RESPONSE);
    return false;
  }
  return true;
}

export function createContactController({ mailTransport } = {}) {
  return {
    async submitContact(req, res, next) {
      try {
        if (!ensureDbConnected(res)) return undefined;

        const prisma = getPrismaClient();
        const name = req.body.name.trim();
        const email = req.body.email.trim().toLowerCase();
        const subject = (req.body.subject || '').trim() || 'Portfolio Inquiry';
        const message = req.body.message.trim();
        const messageHash = computeMessageHash(email, subject, message);

        const cutoff = new Date(Date.now() - DUPLICATE_WINDOW_MS);
        const duplicate = await prisma.contact.findFirst({
          where: {
            messageHash,
            createdAt: { gte: cutoff },
          },
          select: { id: true },
        });

        if (duplicate) {
          return res.status(409).json({
            success: false,
            deliveryStatus: 'failed',
            message: 'Duplicate submission detected. Please wait a few minutes before sending the same message again.',
          });
        }

        const contact = await prisma.contact.create({
          data: {
            name,
            email,
            subject,
            message,
            messageHash,
            status: 'NEW',
            ipAddress: req.ip ? String(req.ip).slice(0, 64) : null,
            userAgent: String(req.get('user-agent') || '').slice(0, 300) || null,
            notifications: {
              create: {
                status: 'PENDING',
              },
            },
          },
          include: {
            notifications: true,
          },
        });

        const notification = contact.notifications[0];
        const delivery = await sendContactNotification(contact, notification, {
          transport: mailTransport,
        });

        if (delivery.sent) {
          return res.status(201).json({
            success: true,
            deliveryStatus: 'sent',
            message: 'Your message has been received and email notification was sent successfully.',
            data: {
              id: contact.id,
              createdAt: contact.createdAt,
            },
          });
        }

        logger.warn('Contact saved in database with pending/failed email delivery', {
          contactId: contact.id,
          notificationId: notification.id,
          deliveryStatus: delivery.status,
          reason: delivery.error,
        });

        return res.status(202).json({
          success: true,
          deliveryStatus: delivery.status,
          message: 'Your message has been received, but email notification is currently pending.',
          data: {
            id: contact.id,
            createdAt: contact.createdAt,
          },
        });
      } catch (error) {
        return next(error);
      }
    },

    async listContacts(req, res, next) {
      try {
        if (!ensureDbConnected(res)) return undefined;
        const prisma = getPrismaClient();
        const page = Number(req.query.page || 1);
        const limit = Number(req.query.limit || 20);
        const where = req.query.status ? { status: req.query.status } : {};

        const [items, total] = await Promise.all([
          prisma.contact.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            skip: (page - 1) * limit,
            take: limit,
            select: {
              id: true,
              name: true,
              email: true,
              subject: true,
              message: true,
              status: true,
              createdAt: true,
              updatedAt: true,
              notifications: {
                orderBy: { createdAt: 'desc' },
                take: 1,
                select: {
                  id: true,
                  status: true,
                  attempts: true,
                  lastError: true,
                  sentAt: true,
                  nextRetryAt: true,
                },
              },
            },
          }),
          prisma.contact.count({ where }),
        ]);

        return res.json({
          success: true,
          data: items,
          pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit) || 1,
          },
        });
      } catch (error) {
        return next(error);
      }
    },

    async getContactById(req, res, next) {
      try {
        if (!ensureDbConnected(res)) return undefined;
        const prisma = getPrismaClient();
        const item = await prisma.contact.findUnique({
          where: { id: req.params.id },
          select: {
            id: true,
            name: true,
            email: true,
            subject: true,
            message: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            notifications: {
              orderBy: { createdAt: 'desc' },
              select: {
                id: true,
                status: true,
                attempts: true,
                lastError: true,
                sentAt: true,
                nextRetryAt: true,
                createdAt: true,
              },
            },
          },
        });

        if (!item) {
          return res.status(404).json({
            success: false,
            message: 'Contact message not found.',
          });
        }

        return res.json({
          success: true,
          data: item,
        });
      } catch (error) {
        return next(error);
      }
    },

    async updateContactStatus(req, res, next) {
      try {
        if (!ensureDbConnected(res)) return undefined;
        const prisma = getPrismaClient();
        const updated = await prisma.contact.update({
          where: { id: req.params.id },
          data: { status: req.body.status },
          select: {
            id: true,
            name: true,
            email: true,
            subject: true,
            message: true,
            status: true,
            createdAt: true,
            updatedAt: true,
          },
        });

        return res.json({
          success: true,
          message: 'Contact message status updated.',
          data: updated,
        });
      } catch (error) {
        if (error?.code === 'P2025') {
          return res.status(404).json({
            success: false,
            message: 'Contact message not found.',
          });
        }
        return next(error);
      }
    },

    async deleteContact(req, res, next) {
      try {
        if (!ensureDbConnected(res)) return undefined;
        const prisma = getPrismaClient();
        await prisma.contact.delete({
          where: { id: req.params.id },
        });

        return res.json({
          success: true,
          message: 'Contact message deleted.',
        });
      } catch (error) {
        if (error?.code === 'P2025') {
          return res.status(404).json({
            success: false,
            message: 'Contact message not found.',
          });
        }
        return next(error);
      }
    },
  };
}
