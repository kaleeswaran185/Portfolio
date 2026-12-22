import { getSmtpConfig } from './contact.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, message: 'Method not allowed.' });
  }

  const smtp = getSmtpConfig();

  return res.status(200).json({
    success: true,
    service: 'portfolio-vercel-api',
    databaseConfigured: Boolean(process.env.DATABASE_URL),
    smtpConfigured: smtp.valid,
    timestamp: new Date().toISOString(),
  });
}
