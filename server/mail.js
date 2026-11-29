'use strict';
// Sends the 6-digit login code.
//   Gmail (GMAIL_USER + GMAIL_APP_PASSWORD in .env) -> real email
//   Resend (RESEND_API_KEY + UNIMARKET_MAIL_FROM)   -> real email
//   Nothing set (local only)                        -> code prints in the server window
const nodemailer = require('nodemailer');

function mailMode(env = process.env) {
  if (env.GMAIL_USER && env.GMAIL_APP_PASSWORD) return 'email';
  const mode = env.UNIMARKET_MAIL_MODE || (env.NODE_ENV === 'production' ? 'email' : 'console');
  if (mode === 'console' && env.NODE_ENV !== 'production') return mode;
  if (mode === 'email' && env.RESEND_API_KEY && env.UNIMARKET_MAIL_FROM) return mode;
  throw new Error('Email delivery is not configured.');
}

let gmail = null;
function gmailTransport(env) {
  if (!gmail) {
    gmail = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: env.GMAIL_USER, pass: env.GMAIL_APP_PASSWORD }
    });
  }
  return gmail;
}

async function sendCode(email, code, { env = process.env, fetcher = globalThis.fetch, logger = console } = {}) {
  const mode = mailMode(env);
  if (mode === 'console') {
    logger.log(`[DEV] Verification code for ${email}: ${code}`);
    return false;
  }

  const subject = `Your UniMarket code: ${code}`;
  const text = `Your UniMarket verification code is ${code}\n\nIt expires in 10 minutes. If you didn't ask for this, you can ignore this email.`;

  // Gmail
  if (env.GMAIL_USER && env.GMAIL_APP_PASSWORD) {
    await gmailTransport(env).sendMail({
      from: `UniMarket <${env.GMAIL_USER}>`,
      to: email,
      subject,
      text,
      html:
        `<div style="font-family:Arial,sans-serif;max-width:420px;margin:auto;padding:24px">` +
        `<h2 style="color:#002D72;margin:0 0 8px">UniMarket</h2>` +
        `<p>Your verification code is:</p>` +
        `<p style="font-size:32px;font-weight:bold;letter-spacing:6px;color:#002D72;margin:8px 0">${code}</p>` +
        `<p style="color:#5A6478">It expires in 10 minutes. If you didn't ask for this, you can ignore this email.</p>` +
        `</div>`
    });
    return true;
  }

  // Resend
  const response = await fetcher('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.UNIMARKET_MAIL_FROM, to: [email], subject, text }),
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw new Error('Email delivery failed.');
  return true;
}

module.exports = { mailMode, sendCode };
