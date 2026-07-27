import type { RawContent } from '@/types';
import Parser from 'rss-parser';

const parser = new Parser({
  timeout: 8000,
  headers: {
    'User-Agent': 'DevPulse Newsletter Bot/1.0',
  },
});

/**
 * Fetch top articles from dev.to using their RSS feed.
 */
export async function fetchDevTo(limit = 20): Promise<RawContent[]> {
  // dev.to provides a top articles RSS feed
  const feed = await parser.parseURL('https://dev.to/feed');

  return feed.items.slice(0, limit).map((item) => ({
    id: `devto-${item.guid ?? item.link}`,
    source: 'devto' as const,
    title: item.title ?? 'Untitled',
    url: item.link ?? '',
    description: item.contentSnippet?.slice(0, 200) ?? undefined,
    author: item.creator ?? item.author ?? undefined,
    score: undefined, // RSS doesn't provide score; we'll rely on AI scoring
    publishedAt: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
    tags: item.categories?.slice(0, 5) as string[] | undefined,
    metadata: {
      categories: item.categories,
    },
  }));
}
