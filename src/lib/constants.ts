/**
 * Shared constants for newsletter UI components.
 * Used across archive, dashboard, issue, and email template pages.
 */

export const CATEGORY_EMOJI: Record<string, string> = {
  'new-tool': '🛠️',
  release: '🚀',
  tutorial: '📚',
  opinion: '💬',
  news: '📰',
  resource: '📦',
};

export const CATEGORY_LABELS: Record<string, string> = {
  'new-tool': 'New Tool',
  release: 'Release',
  tutorial: 'Tutorial',
  opinion: 'Opinion',
  news: 'News',
  resource: 'Resource',
};

export const SOURCE_LABELS: Record<string, string> = {
  hackernews: 'HN',
  'github-trending': 'GitHub',
  producthunt: 'Product Hunt',
  devto: 'dev.to',
  reddit: 'Reddit',
};
