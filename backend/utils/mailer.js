import nodemailer from 'nodemailer';

// Order of preference: Brevo HTTP API (works on Render free) -> SMTP -> console log
export async function sendMail({ to, subject, text }) {
  const from = process.env.MAIL_FROM || process.env.SMTP_USER;
  if (process.env.BREVO_API_KEY && from) {
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ sender: { email: from, name: 'Campus Food Court' }, to: [{ email: to }], subject, textContent: text }),
    });
    if (!r.ok) throw new Error(`Brevo error ${r.status}: ${await r.text()}`);
    return true;
  }
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const port = Number(process.env.SMTP_PORT || 587);
    const t = nodemailer.createTransport({
      host: process.env.SMTP_HOST, port, secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
    await t.sendMail({ from, to, subject, text });
    return true;
  }
  console.log(`\n[MAIL not configured] To: ${to}\nSubject: ${subject}\n${text}\n`);
  return false;
}
