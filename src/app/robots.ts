import type { MetadataRoute } from 'next';

/**
 * Generate robots.txt for search engine crawlers.
 *
 * Allows crawling of:
 * - Homepage, archive, and all issue pages
 * - RSS feed and sitemap
 *
 * Blocks:
 * - API endpoints (except RSS)
 * - Data files
 * - Next.js internals
 */
export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEWSLETTER_URL ?? 'https://devpulse.dev';

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/_next/', '/.data/'],
      },
      {
        userAgent: 'GPTBot',
        allow: '/',
        disallow: ['/api/'],
      },
    ],
    sitemap: `${baseUrl}/api/sitemap`,
  };
}
