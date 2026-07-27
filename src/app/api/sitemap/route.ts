import { NextRequest, NextResponse } from 'next/server';
import { getAllIssues } from '@/lib/db/issues';

/**
 * GET /api/sitemap — Generate a sitemap.xml with links to all pages.
 *
 * Includes:
 * - Homepage
 * - Archive page
 * - Individual issue pages (query param based)
 * - RSS feed
 * - API endpoints (subscribe)
 */
export async function GET(request: NextRequest) {
  const baseUrl = process.env.NEWSLETTER_URL ?? 'https://devpulse.dev';
  const issues = await getAllIssues();
  const now = new Date().toISOString();

  const urls = [
    // Static pages
    {
      loc: `${baseUrl}/`,
      lastmod: now,
      changefreq: 'weekly',
      priority: '1.0',
    },
    {
      loc: `${baseUrl}/archive`,
      lastmod: now,
      changefreq: 'weekly',
      priority: '0.9',
    },
    // RSS feed
    {
      loc: `${baseUrl}/api/rss`,
      lastmod: now,
      changefreq: 'weekly',
      priority: '0.6',
    },
    // Individual issue pages
    ...issues.map((issue) => ({
      loc: `${baseUrl}/archive?issue=${issue.number}`,
      lastmod: issue.sentAt ?? issue.generatedAt,
      changefreq: 'monthly' as const,
      priority: '0.7',
    })),
  ];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (url) => `  <url>
    <loc>${escapeXml(url.loc)}</loc>
    <lastmod>${new Date(url.lastmod).toISOString()}</lastmod>
    <changefreq>${url.changefreq}</changefreq>
    <priority>${url.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  return new NextResponse(sitemap, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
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
