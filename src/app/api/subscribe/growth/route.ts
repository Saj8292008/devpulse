import { NextRequest, NextResponse } from 'next/server';
import { getGrowthData } from '@/lib/db/subscribers';

/**
 * GET /api/subscribe/growth?days=30 — Get subscriber growth data.
 *
 * Returns daily subscriber counts (new, confirmed, unsubscribed, cumulative)
 * plus summary stats for the dashboard growth chart.
 *
 * Query params:
 *   days  - Number of days of history (default: 30, max: 365)
 */
export async function GET(request: NextRequest) {
  const daysParam = request.nextUrl.searchParams.get('days');
  const days = Math.min(Math.max(parseInt(daysParam ?? '30', 10) || 30, 7), 365);

  try {
    const { daily, summary } = await getGrowthData(days);

    return NextResponse.json({
      daily,
      summary,
      meta: {
        days,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('[API] Growth data error:', error);
    return NextResponse.json(
      { error: 'Failed to load growth data' },
      { status: 500 }
    );
  }
}
