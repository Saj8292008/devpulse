import { NextRequest, NextResponse } from 'next/server';
import { getAllIssues } from '@/lib/db/issues';

/**
 * GET /api/rss — Generate an RSS 2.0 feed of all past newsletter issues.
 *
 * Each issue becomes an <item> with:
 * - <title> — the issue subject
 * - <link> — URL to the issue (or archive page)
 * - <description> — HTML content listing all curated items
 * - <pubDate> — ISO date of when the issue was generated
 * - <guid> — unique identifier
 * - <category> — "DevPulse Newsletter"
 */
export async function GET(request: NextRequest) {
  const baseUrl = process.env.NEWSLETTER_URL ?? 'https://devpulse.dev';
  const issues = await getAllIssues();

  const items = issues.map((issue) => {
    const link = `${baseUrl}/archive?issue=${issue.number}`;
    const pubDate = new Date(issue.generatedAt).toUTCString();

    // Build HTML description with all items
    const itemsList = issue.items
      .map((item) => {
        const categoryEmoji = {
          'new-tool': '🛠️',
          release: '🚀',
          tutorial: '📚',
          opinion: '💬',
          news: '📰',
          resource: '📦',
        }[item.category] ?? '📰';

        return `<li style="margin-bottom:12px;padding:8px 12px;background:#f8fafc;border-radius:8px;border-left:3px solid #0c93e7;">
          <strong><a href="${escapeXml(item.url ?? '')}" style="color:#0f172a;text-decoration:none;">${escapeXml(item.title)}</a></strong>
          <br/>
          <span style="color:#64748b;font-size:14px;">${escapeXml(item.aiSummary)}</span>
          <br/>
          <span style="color:#94a3b8;font-size:12px;">${categoryEmoji} ${item.category} · Score: ${item.aiScore}/10${item.author ? ` · by ${escapeXml(item.author)}` : ''}</span>
        </li>`;
      })
      .join('\n');

    return `
    <item>
      <title>${escapeXml(issue.subject)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="false">devpulse-issue-${issue.number}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>DevPulse Newsletter</category>
      <description><![CDATA[
        <div style="font-family:system-ui,sans-serif;max-width:600px;">
          <h2 style="color:#0c93e7;margin-bottom:4px;">${escapeXml(issue.subject)}</h2>
          <p style="color:#64748b;font-size:14px;margin-bottom:16px;">${escapeXml(issue.preheader)}</p>
          <ul style="list-style:none;padding:0;margin:0;">
            ${itemsList}
          </ul>
        </div>
      ]]></description>
    </item>`;
  }).join('\n');

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>DevPulse — AI-Powered Developer Tools Newsletter</title>
    <link>${escapeXml(baseUrl)}</link>
    <description>The best developer tools, libraries, and resources — curated weekly by AI. No noise, no spam.</description>
    <language>en</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(baseUrl)}/api/rss" rel="self" type="application/rss+xml" />
    <image>
      <url>${escapeXml(baseUrl)}/favicon.ico</url>
      <title>DevPulse</title>
      <link>${escapeXml(baseUrl)}</link>
    </image>
    ${items}
  </channel>
</rss>`;

  return new NextResponse(rss, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  });
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
