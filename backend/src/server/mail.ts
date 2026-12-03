import nodemailer from 'nodemailer';
import fs from 'fs';
import path from 'path';

interface MailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

const LOGS_DIR = path.resolve(process.cwd(), 'logs');
const OUTBOX = path.join(LOGS_DIR, 'outbox.log');

function createTransport() {
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  return nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth:
      process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' }
        : undefined,
  });
}

function ensureLogsDir(): void {
  fs.mkdirSync(LOGS_DIR, { recursive: true });
}

function toDevOutbox(opts: MailOptions): void {
  ensureLogsDir();
  const entry =
    `--- ${new Date().toISOString()} ---\n` +
    `To: ${opts.to}\n` +
    `Subject: ${opts.subject}\n` +
    `\n` +
    `${opts.text}\n\n`;
  fs.appendFileSync(OUTBOX, entry);
}

/**
 * Send a notification email. Never include request, reply, or testimony text
 * in the message body -- that is enforced by the callers.
 *
 * Real delivery requires SMTP env vars (SMTP_HOST, SMTP_PORT, SMTP_USER,
 * SMTP_PASS, SMTP_FROM, SMTP_SECURE). Without them the message is written to
 * logs/outbox.log so the flow can be tested and reviewed without sending real
 * email.
 */
export async function sendMail(opts: MailOptions): Promise<{
  ok: boolean;
  info?: string;
  error?: string;
}> {
  const smtp = createTransport();
  if (smtp) {
    try {
      const info = await smtp.sendMail({
        from: process.env.SMTP_FROM || 'Selah <noreply@selah.local>',
        to: opts.to,
        subject: opts.subject,
        text: opts.text,
        html: opts.html,
      });
      return { ok: true, info: String(info.messageId) };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  toDevOutbox(opts);
  console.log('[mail:dev] to=%s subject=%s', opts.to, opts.subject);
  return { ok: true, info: 'dev-outbox' };
}
