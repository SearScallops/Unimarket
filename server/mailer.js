// Sends the 6-digit login code by email (Gmail).
// If the Gmail settings aren't in .env, it prints the code in the
// server window instead, so teammates can still run UniMarket locally.
const nodemailer = require('nodemailer');

const GMAIL_USER = process.env.GMAIL_USER;
const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD;

let transporter = null;
if (GMAIL_USER && GMAIL_APP_PASSWORD) {
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD }
  });
}

async function sendCode(email, code) {
  // No Gmail settings: show the code in the server window (local testing)
  if (!transporter) {
    console.log(`[DEV] Verification code for ${email}: ${code}`);
    return;
  }

  await transporter.sendMail({
    from: `UniMarket <${GMAIL_USER}>`,
    to: email,
    subject: `Your UniMarket code: ${code}`,
    text:
      `Your UniMarket verification code is ${code}\n\n` +
      `It expires in 10 minutes. If you didn't ask for this, you can ignore this email.`,
    html:
      `<div style="font-family:Arial,sans-serif;max-width:420px;margin:auto;padding:24px">` +
      `<h2 style="color:#002D72;margin:0 0 8px">UniMarket</h2>` +
      `<p>Your verification code is:</p>` +
      `<p style="font-size:32px;font-weight:bold;letter-spacing:6px;color:#002D72;margin:8px 0">${code}</p>` +
      `<p style="color:#5A6478">It expires in 10 minutes. If you didn't ask for this, you can ignore this email.</p>` +
      `</div>`
  });
}

module.exports = { sendCode };