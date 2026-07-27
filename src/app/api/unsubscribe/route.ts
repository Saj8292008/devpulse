import { NextRequest, NextResponse } from 'next/server';
import { unsubscribeByToken } from '@/lib/db/subscribers';

/**
 * GET /api/unsubscribe?token=xxx — Unsubscribe a user.
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('token');

  if (!token) {
    return NextResponse.redirect(new URL('/?error=missing-token', request.url));
  }

  const result = await unsubscribeByToken(token);

  if (result.success) {
    return NextResponse.redirect(new URL('/?unsubscribed=true', request.url));
  }

  return NextResponse.redirect(new URL('/?error=invalid-token', request.url));
}

/**
 * POST /api/unsubscribe — Unsubscribe via JSON body.
 */
export async function POST(request: NextRequest) {
  try {
    const { token } = await request.json();

    if (!token) {
      return NextResponse.json(
        { error: 'Unsubscribe token required' },
        { status: 400 }
      );
    }

    const result = await unsubscribeByToken(token);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: 'Invalid request' },
      { status: 400 }
    );
  }
}
