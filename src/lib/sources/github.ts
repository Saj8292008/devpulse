import type { RawContent } from '@/types';

/**
 * Fetch trending repositories from GitHub.
 * Uses the unofficial trending API (community-maintained).
 * Falls back to GitHub search API if the trending endpoint is unavailable.
 */
export async function fetchGitHubTrending(days = 7): Promise<RawContent[]> {
  const since = days <= 1 ? 'daily' : days <= 7 ? 'weekly' : 'monthly';

  // Try the community trending API first
  try {
    const res = await fetch(
      `https://api.gitterapp.com/repositories?since=${since}&spoken_language_code=en`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (res.ok) {
      const repos: any[] = await res.json();
      return repos.slice(0, 25).map((repo) => ({
        id: `gh-${repo.author}-${repo.name}`,
        source: 'github-trending' as const,
        title: `${repo.author}/${repo.name}`,
        url: repo.url,
        description: repo.description ?? undefined,
        author: repo.author,
        score: repo.stars ?? 0,
        publishedAt: new Date().toISOString(),
        tags: repo.language ? [repo.language.toLowerCase()] : undefined,
        metadata: {
          stars: repo.stars,
          forks: repo.forks,
          language: repo.language,
          currentPeriodStars: repo.currentPeriodStars,
        },
      }));
    }
  } catch {
    // Fall through to GitHub search API
  }

  // Fallback: GitHub Search API (recent repos with many stars)
  const dateThreshold = new Date();
  dateThreshold.setDate(dateThreshold.getDate() - days);
  const sinceDate = dateThreshold.toISOString().split('T')[0];

  const searchRes = await fetch(
    `https://api.github.com/search/repositories?q=created:>${sinceDate}+stars:>50+language:en&sort=stars&order=desc&per_page=25`
  );

  if (!searchRes.ok) {
    console.error(`GitHub search API error: ${searchRes.status}`);
    return [];
  }

  const data = await searchRes.json();
  return (data.items ?? []).map((repo: any) => ({
    id: `gh-${repo.owner.login}-${repo.name}`,
    source: 'github-trending' as const,
    title: `${repo.full_name}`,
    url: repo.html_url,
    description: repo.description ?? undefined,
    author: repo.owner.login,
    score: repo.stargazers_count,
    publishedAt: repo.created_at,
    tags: repo.language ? [repo.language.toLowerCase()] : undefined,
    metadata: {
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      language: repo.language,
    },
  }));
}
