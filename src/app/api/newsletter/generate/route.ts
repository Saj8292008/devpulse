import { NextRequest, NextResponse } from 'next/server';
import { runPipeline } from '@/scripts/generate-newsletter';

/**
 * POST /api/newsletter/generate — Manually trigger newsletter generation.
 * Requires admin auth via Bearer token.
 */
export async function POST(request: NextRequest) {
  // Auth check
  const authHeader = request.headers.get('authorization');
  const adminSecret = process.env.ADMIN_SECRET ?? process.env.CRON_SECRET;

  if (adminSecret && authHeader !== `Bearer ${adminSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { dryRun = false, testEmail, maxItems = 8 } = body;

    const result = await runPipeline({ dryRun, testEmail, maxItems });

    return NextResponse.json({
      success: true,
      issue: {
        number: result.issue.number,
        subject: result.issue.subject,
        preheader: result.issue.preheader,
        itemCount: result.issue.items.length,
        items: result.issue.items.map((i) => ({
          title: i.raw.title,
          summary: i.aiSummary,
          score: i.aiScore,
          category: i.category,
          url: i.raw.url,
        })),
      },
      sendResult: result.sendResult,
      htmlLength: result.html.length,
    });
  } catch (error) {
    console.error('[API] Generate error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Generation failed' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/newsletter/generate — Preview the latest generated newsletter HTML.
 */
export async function GET() {
  const result = await runPipeline({ dryRun: true, maxItems: 8 });

  return new NextResponse(result.html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
    },
  });
}
