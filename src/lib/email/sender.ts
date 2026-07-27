import { Resend } from 'resend';
import type { Subscriber } from '@/types';

// Lazy init — Resend constructor throws if RESEND_API_KEY is missing
let _resend: Resend | null = null;

function getResend(): Resend {
  if (!_resend) {
    const key = process.env.RESEND_API_KEY;
    if (!key) {
      throw new Error('RESEND_API_KEY environment variable is required to send emails');
    }
    _resend = new Resend(key);
  }
  return _resend;
}

interface SendNewsletterParams {
  subject: string;
  preheader?: string;
  html: string;
  subscribers: Subscriber[];
  fromEmail?: string;
  batchId?: string;
}

interface SendResult {
  totalSent: number;
  failed: number;
  errors: string[];
}

/**
 * Send newsletter to all confirmed subscribers via Resend.
 * Uses batch sending for efficiency.
 */
export async function sendNewsletter(params: SendNewsletterParams): Promise<SendResult> {
  const {
    subject,
    html,
    subscribers,
    fromEmail = process.env.NEWSLETTER_FROM_EMAIL ?? 'newsletter@devpulse.dev',
  } = params;

  const confirmed = subscribers.filter((s) => s.confirmed);
  
  if (confirmed.length === 0) {
    console.log('[Email] No confirmed subscribers to send to');
    return { totalSent: 0, failed: 0, errors: [] };
  }

  const result: SendResult = { totalSent: 0, failed: 0, errors: [] };

  // Resend batch API accepts up to 100 emails per batch
  const BATCH_SIZE = 100;

  for (let i = 0; i < confirmed.length; i += BATCH_SIZE) {
    const batch = confirmed.slice(i, i + BATCH_SIZE);

    try {
      const emails = batch.map((subscriber) => ({
        from: `DevPulse <${fromEmail}>`,
        to: [subscriber.email],
        subject,
        html: personalizeHTML(html, subscriber),
        headers: {
          'List-Unsubscribe': `<${process.env.NEWSLETTER_URL ?? 'https://devpulse.dev'}/api/unsubscribe?token=${subscriber.unsubscribeToken}>`,
          'X-Mailer': 'DevPulse Newsletter',
        },
      }));

      const { data, error } = await getResend().batch.send(emails);

      if (error) {
        console.error(`[Email] Batch ${i}-${i + batch.length} error:`, error);
        result.failed += batch.length;
        result.errors.push(String(error));
      } else {
        result.totalSent += batch.length;
        console.log(`[Email] Sent batch ${i}-${i + batch.length} (${batch.length} emails)`);
      }
    } catch (err) {
      console.error(`[Email] Batch ${i}-${i + batch.length} exception:`, err);
      result.failed += batch.length;
      result.errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  console.log(`[Email] Complete: ${result.totalSent} sent, ${result.failed} failed`);
  return result;
}

/**
 * Send a single email (for transactional emails like confirmation, welcome).
 */
export async function sendEmail(
  toEmail: string,
  subject: string,
  html: string
): Promise<boolean> {
  try {
    const { error } = await getResend().emails.send({
      from: `DevPulse <${process.env.NEWSLETTER_FROM_EMAIL ?? 'newsletter@devpulse.dev'}>`,
      to: [toEmail],
      subject,
      html,
    });

    if (error) {
      console.error(`[Email] Send error to ${toEmail}:`, error);
      return false;
    }

    console.log(`[Email] Sent to ${toEmail}: "${subject}"`);
    return true;
  } catch (err) {
    console.error(`[Email] Send exception to ${toEmail}:`, err);
    return false;
  }
}

/**
 * Send a single test email (for development/preview).
 */
export async function sendTestEmail(
  html: string,
  toEmail: string,
  subject: string
): Promise<boolean> {
  return sendEmail(toEmail, `[TEST] ${subject}`, html);
}

/** Personalize HTML with subscriber name */
function personalizeHTML(html: string, subscriber: Subscriber): string {
  const name = subscriber.name ?? 'developer';
  return html.replace(
    /<h1([^>]*)>/i,
    `<h1$1>`
  ).replace(
    /Issue #\d+/,
    (match) => `Hey ${name} — ${match}`
  );
}
