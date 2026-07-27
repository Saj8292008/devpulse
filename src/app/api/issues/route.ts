import { NextRequest, NextResponse } from 'next/server';
import { getAllIssues, getIssue, getIssueCount } from '@/lib/db/issues';

/**
 * GET /api/issues — List all past issues (summary only).
 * GET /api/issues?number=42 — Get a single issue by number.
 */
export async function GET(request: NextRequest) {
  const number = request.nextUrl.searchParams.get('number');

  if (number) {
    const issueNum = parseInt(number, 10);
    if (isNaN(issueNum)) {
      return NextResponse.json({ error: 'Invalid issue number' }, { status: 400 });
    }

    const issue = await getIssue(issueNum);
    if (!issue) {
      return NextResponse.json({ error: 'Issue not found' }, { status: 404 });
    }

    return NextResponse.json(issue);
  }

  const issues = await getAllIssues();
  const count = await getIssueCount();

  return NextResponse.json({
    count,
    issues: issues.map((issue) => ({
      number: issue.number,
      subject: issue.subject,
      preheader: issue.preheader,
      itemCount: issue.items.length,
      generatedAt: issue.generatedAt,
      sentAt: issue.sentAt,
    })),
  });
}
