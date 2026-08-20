const nodemailer = require('nodemailer');

let transporter = null;

const isConfigured = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const getTransporter = () => {
  if (transporter) return transporter;
  if (!isConfigured()) return null;

  const port = parseInt(process.env.SMTP_PORT, 10) || 587;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
};

const verifyMailer = async () => {
  const t = getTransporter();
  if (!t) {
    console.warn('Mailer not configured — password reset emails will be logged, not sent.');
    return;
  }
  try {
    await t.verify();
    console.log('Mailer ready');
  } catch (err) {
    console.error('Mailer verification failed:', err.message);
  }
};

const sendMail = async ({ to, subject, html, text }) => {
  const t = getTransporter();
  if (!t) {
    console.log(`\n[mailer:dev] To: ${to}\n[mailer:dev] Subject: ${subject}\n[mailer:dev] ${text || ''}\n`);
    return false;
  }
  await t.sendMail({ from: process.env.EMAIL_FROM || process.env.SMTP_USER, to, subject, text, html });
  return true;
};

module.exports = { sendMail, verifyMailer, isConfigured };
