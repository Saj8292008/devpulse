import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getIssue, getLatestIssueNumber } from '@/lib/db/issues';
import { formatDate } from '@/lib/utils';
import { CATEGORY_EMOJI, SOURCE_LABELS } from '@/lib/constants';

interface Props {
  params: { number: string };
}

// ─── Dynamic OG Metadata ──────────────────────────────────

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const issueNumber = parseInt(params.number, 10);
  if (isNaN(issueNumber)) return { title: 'Issue Not Found — DevPulse' };

  const issue = await getIssue(issueNumber);
  if (!issue) return { title: 'Issue Not Found — DevPulse' };

  const baseUrl = process.env.NEWSLETTER_URL ?? 'https://devpulse.dev';
  const itemList = issue.items
    .slice(0, 5)
    .map((i) => i.title)
    .join(', ');

  const description =
    issue.preheader ||
    `${issue.items.length} curated developer tools and articles. Top picks: ${itemList}`;

  return {
    title: `${issue.subject} — DevPulse`,
    description,
    openGraph: {
      title: issue.subject,
      description,
      url: `${baseUrl}/archive/${issue.number}`,
      siteName: 'DevPulse',
      type: 'article',
      publishedTime: issue.generatedAt,
      modifiedTime: issue.sentAt ?? issue.generatedAt,
      authors: ['DevPulse AI'],
      tags: issue.items.map((i) => i.category),
    },
    twitter: {
      card: 'summary_large_image',
      title: issue.subject,
      description,
    },
    alternates: {
      canonical: `${baseUrl}/archive/${issue.number}`,
    },
  };
}

// ─── Page Component ───────────────────────────────────────

export default async function IssuePage({ params }: Props) {
  const issueNumber = parseInt(params.number, 10);
  if (isNaN(issueNumber)) notFound();

  const issue = await getIssue(issueNumber);
  if (!issue) notFound();

  return (
    <main className="min-h-screen bg-slate-50">
      {/* ─── Header ─────────────────────────────────────── */}
      <div className="hero-gradient">
        <div className="max-w-3xl mx-auto px-6 pt-16 pb-20 text-center">
          <Link
            href="/archive"
            className="inline-flex items-center gap-2 text-white/60 hover:text-white text-sm mb-6 transition"
          >
            ← Back to Archive
          </Link>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white/70 text-xs font-semibold mb-4 border border-white/10">
            Issue #{issue.number}
          </div>

          <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-4 leading-tight">
            {issue.subject}
          </h1>

          <p className="text-lg text-white/70 max-w-xl mx-auto mb-4">
            {issue.preheader}
          </p>

          <div className="flex items-center justify-center gap-4 text-sm text-white/50">
            <span>{formatDate(issue.generatedAt)}</span>
            <span>·</span>
            <span>{issue.items.length} items</span>
            {issue.sentAt && (
              <>
                <span>·</span>
                <span>Sent {formatDate(issue.sentAt)}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ─── Items ──────────────────────────────────────── */}
      <div className="max-w-3xl mx-auto px-6 py-12">
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="divide-y divide-slate-100">
            {issue.items.map((item, idx) => (
              <a
                key={idx}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block px-6 py-5 hover:bg-slate-50/50 transition group"
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 rounded-full text-slate-600">
                    {CATEGORY_EMOJI[item.category] ?? '📰'} {item.category}
                  </span>
                  <span className="text-xs font-medium px-2 py-0.5 bg-slate-50 rounded-full text-slate-500">
                    {SOURCE_LABELS[item.source] ?? item.source}
                  </span>
                  {item.aiScore >= 9 && (
                    <span className="text-xs font-bold px-2 py-0.5 bg-amber-50 text-amber-600 rounded-full">
                      🔥 TOP PICK
                    </span>
                  )}
                  <span className="ml-auto text-xs text-brand-600 font-semibold">
                    {item.aiScore}/10
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 mb-1 group-hover:text-brand-700 transition">
                  {item.title}
                  <svg
                    className="inline-block w-4 h-4 ml-1.5 opacity-0 group-hover:opacity-100 transition"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                    />
                  </svg>
                </h3>

                <p className="text-sm text-slate-500 leading-relaxed mb-2">
                  {item.aiSummary}
                </p>

                <div className="flex items-center gap-3 text-xs text-slate-400">
                  {item.author && <span>by {item.author}</span>}
                  {item.score && <span>⬆ {item.score.toLocaleString()}</span>}
                </div>
              </a>
            ))}
          </div>
        </div>

        {/* ─── Navigation ─────────────────────────────────── */}
        <div className="flex items-center justify-between mt-8">
          {issueNumber > 1 ? (
            <Link
              href={`/archive/${issueNumber - 1}`}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-600 hover:border-brand-300 hover:text-brand-700 transition"
            >
              ← Previous issue
            </Link>
          ) : (
            <div />
          )}

          <Link
            href="/archive"
            className="px-4 py-2 rounded-xl bg-slate-100 text-sm font-medium text-slate-600 hover:bg-slate-200 transition"
          >
            All issues
          </Link>

          <Link
            href={`/archive/${issueNumber + 1}`}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-600 hover:border-brand-300 hover:text-brand-700 transition"
          >
            Next issue →
          </Link>
        </div>
      </div>

      {/* ─── Footer ─────────────────────────────────────── */}
      <footer className="border-t border-slate-200 py-8 bg-white">
        <div className="max-w-5xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-slate-400">
          <div className="flex items-center gap-2">
            <span className="text-lg">⚡</span>
            <span className="font-semibold text-slate-600">DevPulse</span>
            <span>· AI-powered dev newsletter</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/" className="hover:text-slate-600 transition">Home</Link>
            <Link href="/archive" className="hover:text-slate-600 transition">Archive</Link>
            <a href="/api/rss" className="hover:text-slate-600 transition" target="_blank">RSS</a>
          </div>
        </div>
      </footer>
    </main>
  );
}
