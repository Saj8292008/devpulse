/** A single piece of content collected from a source */
export interface RawContent {
  id: string;
  source: ContentSource;
  title: string;
  url: string;
  description?: string;
  author?: string;
  score?: number;       // source-native score (upvotes, stars, etc.)
  publishedAt: string;  // ISO date
  tags?: string[];
  metadata?: Record<string, unknown>;
}

/** Content after AI has curated and scored it */
export interface CuratedContent {
  raw: RawContent;
  aiScore: number;       // 1-10 relevance score
  aiSummary: string;     // one-line AI-generated summary
  category: ContentCategory;
  tweetHook: string;     // social media hook for cross-posting
  included: boolean;     // whether it made the cut for the newsletter
}

/** Newsletter issue ready to send (with full CuratedContent items) */
export interface NewsletterIssue {
  id: string;
  number: number;
  subject: string;
  preheader: string;
  items: CuratedContent[];
  generatedAt: string;
  sentAt?: string;
}

/** Flattened issue item as stored in the database.
 *  saveIssue strips CuratedContent down to these fields. */
export interface StoredIssueItem {
  title: string;
  url: string;
  source: ContentSource;
  author?: string;
  aiScore: number;
  aiSummary: string;
  category: string;
  tweetHook: string;
  score?: number;
}

/** Newsletter issue as stored/loaded from the database */
export interface StoredNewsletterIssue {
  id: string;
  number: number;
  subject: string;
  preheader: string;
  items: StoredIssueItem[];
  generatedAt: string;
  sentAt?: string;
}

/** Subscriber record */
export interface Subscriber {
  email: string;
  name?: string;
  subscribedAt: string;
  confirmed: boolean;
  confirmationToken?: string;
  unsubscribeToken: string;
  tags?: string[];
}

/** Content sources the aggregator supports */
export type ContentSource =
  | 'hackernews'
  | 'github-trending'
  | 'producthunt'
  | 'devto'
  | 'reddit';

/** Newsletter content categories */
export type ContentCategory =
  | 'new-tool'
  | 'release'
  | 'tutorial'
  | 'opinion'
  | 'news'
  | 'resource';

/** Configuration for a content source */
export interface SourceConfig {
  name: ContentSource;
  enabled: boolean;
  fetchLimit: number;
  minScore?: number;
}

/** Full newsletter config */
export interface NewsletterConfig {
  name: string;
  url: string;
  fromEmail: string;
  sources: SourceConfig[];
  maxItems: number;
  scheduleHour: number; // UTC hour to generate & send
  timezone: string;
}
