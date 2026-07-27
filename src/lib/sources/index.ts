import type { RawContent, ContentSource } from '@/types';
import { fetchHackerNews } from './hackernews';
import { fetchGitHubTrending } from './github';
import { fetchDevTo } from './devto';
import { fetchReddit } from './reddit';
import { fetchProductHunt } from './producthunt';

export interface AggregatorOptions {
  hnLimit?: number;
  githubDays?: number;
  devtoLimit?: number;
  redditSubs?: string[];
  redditLimit?: number;
  phLimit?: number;
}

// Default source limits — overridable via env vars and per-call options.
//   PULSE_HN_LIMIT       — Hacker News stories to fetch (default: 30, light: 5)
//   PULSE_GITHUB_DAYS    — GitHub trending days (default: 7, light: 1)
//   PULSE_DEVTO_LIMIT    — dev.to articles (default: 20, light: 3)
//   PULSE_REDDIT_LIMIT   — Reddit posts per subreddit (default: 5, light: 2)

function envInt(name: string, fallback: number): number {
  const v = process.env[name];
  return v ? parseInt(v, 10) || fallback : fallback;
}

/**
 * Aggregate content from all enabled sources.
 * Returns deduplicated RawContent[] sorted by recency.
 */
export async function aggregateContent(
  opts: AggregatorOptions = {}
): Promise<RawContent[]> {
  const light = process.env.PULSE_LIGHT === 'true';

  const results = await Promise.allSettled([
    fetchHackerNews(opts.hnLimit ?? envInt('PULSE_HN_LIMIT', light ? 5 : 30)),
    fetchGitHubTrending(opts.githubDays ?? envInt('PULSE_GITHUB_DAYS', light ? 1 : 7)),
    fetchDevTo(opts.devtoLimit ?? envInt('PULSE_DEVTO_LIMIT', light ? 3 : 20)),
    fetchReddit(opts.redditSubs, opts.redditLimit ?? envInt('PULSE_REDDIT_LIMIT', light ? 2 : 5)),
    fetchProductHunt(opts.phLimit ?? envInt('PULSE_PH_LIMIT', light ? 3 : 20)),
  ]);

  const allContent: RawContent[] = [];

  for (const result of results) {
    if (result.status === 'fulfilled') {
      allContent.push(...result.value);
    } else {
      console.error('Source fetch failed:', result.reason);
    }
  }

  // Deduplicate by URL
  const seen = new Set<string>();
  const deduped = allContent.filter((item) => {
    const key = normalizeUrl(item.url);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // Sort by published date (newest first)
  deduped.sort(
    (a, b) =>
      new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );

  console.log(
    `[Aggregator] Collected ${allContent.length} items, ${deduped.length} after dedup`
  );
  return deduped;
}

/** Normalize URLs for deduplication */
function normalizeUrl(url: string): string {
  try {
    const u = new URL(url);
    // Strip tracking params
    u.searchParams.delete('utm_source');
    u.searchParams.delete('utm_medium');
    u.searchParams.delete('utm_campaign');
    u.searchParams.delete('ref');
    return u.pathname.toLowerCase().replace(/\/$/, '');
  } catch {
    return url.toLowerCase();
  }
}
