import { NextRequest, NextResponse } from 'next/server';
import { Redis } from '@upstash/redis';

/**
 * Resend webhook endpoint for email event tracking.
 *
 * POST /api/webhooks/resend
 *
 * Receives email.opened, email.delivered, email.bounced, etc. events from Resend.
 * Stores open events in Redis for the dashboard.
 *
 * Events tracked:
 * - email.opened — recipient opened the email
 * - email.delivered — email was accepted by recipient's mail server
 * - email.bounced — email failed to deliver
 * - email.clicked — recipient clicked a link
 */

// Redis connection
function getRedis(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

// In-memory fallback for local dev
const memoryEvents = new Map<string, any[]>();

// Svix signature verification (optional but recommended)
async function verifySignature(
  body: string,
  headers: Headers
): Promise<boolean> {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) {
    // If no secret configured, skip verification (dev mode)
    console.warn('[Webhook] RESEND_WEBHOOK_SECRET not set — skipping signature verification');
    return true;
  }

  const svixId = headers.get('svix-id');
  const svixTimestamp = headers.get('svix-timestamp');
  const svixSignature = headers.get('svix-signature');

  if (!svixId || !svixTimestamp || !svixSignature) {
    console.error('[Webhook] Missing Svix headers');
    return false;
  }

  try {
    // Use crypto.subtle for HMAC verification (Edge-compatible)
    const encoder = new TextEncoder();
    const keyData = encoder.encode(secret);
    const key = await crypto.subtle.importKey(
      'raw',
      keyData,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );

    const signedContent = `${svixId}.${svixTimestamp}.${body}`;
    const signature = await crypto.subtle.sign(
      'HMAC',
      key,
      encoder.encode(signedContent)
    );

    // Convert to base64
    const expectedSignature = btoa(
      String.fromCharCode(...new Uint8Array(signature))
    );

    // Check if any of the signatures match
    const signatures = svixSignature.split(' ');
    return signatures.some((sig) => {
      const [version, hash] = sig.split(',');
      return version === 'v1' && hash === expectedSignature;
    });
  } catch (err) {
    console.error('[Webhook] Signature verification failed:', err);
    return false;
  }
}

export async function POST(request: NextRequest) {
  const body = await request.text();

  // Verify webhook signature
  const isValid = await verifySignature(body, request.headers);
  if (!isValid) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  let event: any;
  try {
    event = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { type, data } = event;
  const timestamp = new Date().toISOString();

  console.log(`[Webhook] Received event: ${type}`);

  const db = getRedis();

  switch (type) {
    case 'email.opened': {
      // Extract issue number from tags if available
      const issueNumber = data.tags?.issueNumber ?? data.tags?.issue ?? null;

      if (issueNumber) {
        const key = `devpulse:webhook-opens:${issueNumber}`;
        const entry = JSON.stringify({
          emailId: data.email_id,
          to: data.to?.[0],
          timestamp,
        });

        if (db) {
          await db.lpush(key, entry);
        } else {
          const events = memoryEvents.get(key) ?? [];
          events.push(entry);
          memoryEvents.set(key, events);
        }

        console.log(`[Webhook] Email opened — Issue #${issueNumber}`);
      }

      // Also store in the general opens log for dashboard
      if (issueNumber) {
        const generalKey = `devpulse:opens:${issueNumber}`;
        if (db) {
          await db.lpush(generalKey, timestamp);
        } else {
          const events = memoryEvents.get(generalKey) ?? [];
          events.push(timestamp);
          memoryEvents.set(generalKey, events);
        }
      }
      break;
    }

    case 'email.delivered': {
      console.log(`[Webhook] Email delivered — ID: ${data.email_id}`);
      break;
    }

    case 'email.bounced': {
      console.log(`[Webhook] Email bounced — ID: ${data.email_id}, Reason: ${data.bounce_type}`);
      break;
    }

    case 'email.clicked': {
      console.log(`[Webhook] Email clicked — ID: ${data.email_id}, URL: ${data.click?.url}`);
      break;
    }

    default:
      console.log(`[Webhook] Unhandled event type: ${type}`);
  }

  return NextResponse.json({ received: true });
}
