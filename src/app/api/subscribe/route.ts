import { NextRequest, NextResponse } from 'next/server';
import { addSubscriber } from '@/lib/db/subscribers';
import { sendEmail } from '@/lib/email/sender';
import { generateConfirmationHTML } from '@/lib/template/confirmation';

/**
 * POST /api/subscribe — Add a new subscriber and send confirmation email.
 * Body: { email: string, name?: string }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, name } = body;

    if (!email || typeof email !== 'string') {
      return NextResponse.json(
        { error: 'Valid email address required' },
        { status: 400 }
      );
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email address format' },
        { status: 400 }
      );
    }

    const result = await addSubscriber(email, name);

    // Send confirmation email if subscriber was added (or re-sent)
    if (result.subscriber && result.subscriber.confirmationToken) {
      const baseUrl = process.env.NEWSLETTER_URL ?? 'https://devpulse.dev';
      const confirmationUrl = `${baseUrl}/api/subscribe/confirm?token=${result.subscriber.confirmationToken}`;
      const unsubscribeUrl = `${baseUrl}/api/unsubscribe?token=${result.subscriber.unsubscribeToken}`;

      const html = generateConfirmationHTML({
        name: result.subscriber.name,
        confirmationUrl,
        unsubscribeUrl,
      });

      // Fire and forget — don't block the response on email send
      sendEmail(
        result.subscriber.email,
        'Confirm your subscription to DevPulse ⚡',
        html
      ).catch((err) => console.error('[Subscribe] Failed to send confirmation email:', err));
    }

    return NextResponse.json(result, {
      status: result.success ? 201 : 409,
    });
  } catch (error) {
    console.error('[API] Subscribe error:', error);
    return NextResponse.json(
      { error: 'Something went wrong. Please try again.' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/subscribe — Get subscriber count (public).
 */
export async function GET() {
  const { getSubscriberCount } = await import('@/lib/db/subscribers');
  const counts = await getSubscriberCount();
  return NextResponse.json(counts);
}
