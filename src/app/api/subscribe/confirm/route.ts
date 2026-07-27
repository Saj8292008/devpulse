import { NextRequest, NextResponse } from 'next/server';
import { confirmByToken } from '@/lib/db/subscribers';
import { sendEmail } from '@/lib/email/sender';
import { generateConfirmationHTML } from '@/lib/template/confirmation';
import { generateWelcomeHTML } from '@/lib/template/welcome';

/**
 * GET /api/subscribe/confirm?token=xxx — Confirm a subscriber's email.
 *
 * On success:
 * - Marks the subscriber as confirmed
 * - Sends a welcome email
 * - Redirects to the home page with a success message
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token');

  if (!token) {
    return NextResponse.redirect(
      new URL('/?error=missing-confirmation-token', request.url)
    );
  }

  const result = await confirmByToken(token);

  if (!result.success) {
    return NextResponse.redirect(
      new URL('/?error=invalid-confirmation-token', request.url)
    );
  }

  const subscriber = result.subscriber!;
  const baseUrl = process.env.NEWSLETTER_URL ?? 'https://devpulse.dev';

  // Send welcome email
  const welcomeHTML = generateWelcomeHTML({
    name: subscriber.name,
    archiveUrl: `${baseUrl}/archive`,
    unsubscribeUrl: `${baseUrl}/api/unsubscribe?token=${subscriber.unsubscribeToken}`,
  });

  await sendEmail(
    subscriber.email,
    'Welcome to DevPulse! 🎉',
    welcomeHTML
  );

  return NextResponse.redirect(
    new URL('/?confirmed=true', request.url)
  );
}
