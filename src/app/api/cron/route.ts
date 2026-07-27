import { NextRequest, NextResponse } from 'next/server';
import { runPipeline } from '@/scripts/generate-newsletter';

/**
 * Vercel Cron endpoint — triggers newsletter generation and sending.
 * 
 * Schedule: configured in vercel.json (e.g., daily at 8am UTC).
 * Protected by CRON_SECRET header verification.
 */
export async function GET(request: NextRequest) {
  // Verify this is a legitimate Vercel cron request
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  console.log('[Cron] Newsletter generation triggered');

  try {
    const { issue, sendResult } = await runPipeline({ dryRun: false });

    return NextResponse.json({
      success: true,
      issue: {
        number: issue.number,
        subject: issue.subject,
        itemCount: issue.items.length,
      },
      sendResult,
    });
  } catch (error) {
    console.error('[Cron] Pipeline failed:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Pipeline failed' },
      { status: 500 }
    );
  }
}
