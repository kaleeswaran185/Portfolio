export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, message: 'Method not allowed.' });
  }

  const smtpConfigured = Boolean(
    process.env.SMTP_USER && process.env.SMTP_PASS
  );

  return res.status(200).json({
    success: true,
    service: 'portfolio-vercel-api',
    databaseConfigured: Boolean(process.env.DATABASE_URL),
    smtpConfigured,
    timestamp: new Date().toISOString(),
  });
}
