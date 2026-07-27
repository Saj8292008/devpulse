'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { formatDate, timeAgo } from '@/lib/utils';
import { CATEGORY_EMOJI, SOURCE_LABELS } from '@/lib/constants';

interface IssueSummary {
  number: number;
  subject: string;
  preheader: string;
  itemCount: number;
  generatedAt: string;
  sentAt?: string;
}

interface IssueDetail extends IssueSummary {
  items: {
    title: string;
    url: string;
    source: string;
    author?: string;
    aiScore: number;
    aiSummary: string;
    category: string;
    score?: number;
  }[];
}

export default function ArchivePage() {
  const [issues, setIssues] = useState<IssueSummary[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<IssueDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // ─── Filter state ──────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedSource, setSelectedSource] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'date' | 'items'>('date');

  useEffect(() => {
    fetch('/api/issues')
      .then((r) => r.json())
      .then((data) => {
        setIssues(data.issues ?? []);
        setLoading(false);
      })
      .catch(() => {
        setError('Failed to load issues');
        setLoading(false);
      });
  }, []);

  // ─── Filter logic ──────────────────────────────────────
  const filteredIssues = useMemo(() => {
    let result = [...issues];

    // Text search (matches subject or preheader)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (issue) =>
          issue.subject.toLowerCase().includes(q) ||
          issue.preheader.toLowerCase().includes(q)
      );
    }

    // Sort
    if (sortBy === 'items') {
      result.sort((a, b) => b.itemCount - a.itemCount);
    } else {
      result.sort(
        (a, b) =>
          new Date(b.generatedAt).getTime() - new Date(a.generatedAt).getTime()
      );
    }

    return result;
  }, [issues, searchQuery, sortBy]);

  // When an issue is expanded, filter its items by category/source
  const filteredItems = useMemo(() => {
    if (!selectedIssue) return [];

    let items = [...selectedIssue.items];

    if (selectedCategory) {
      items = items.filter((item) => item.category === selectedCategory);
    }

    if (selectedSource) {
      items = items.filter((item) => item.source === selectedSource);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      items = items.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.aiSummary.toLowerCase().includes(q) ||
          (item.author?.toLowerCase().includes(q) ?? false)
      );
    }

    // Sort items by AI score descending
    items.sort((a, b) => b.aiScore - a.aiScore);

    return items;
  }, [selectedIssue, selectedCategory, selectedSource, searchQuery]);

  const loadIssue = async (number: number) => {
    // Clear item-level filters when switching issues
    setSelectedCategory(null);
    setSelectedSource(null);

    try {
      const res = await fetch(`/api/issues?number=${number}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedIssue(data);
      }
    } catch {
      // ignore
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory(null);
    setSelectedSource(null);
    setSortBy('date');
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' || selectedCategory !== null || selectedSource !== null;

  // Get unique categories and sources from selected issue
  const availableCategories = selectedIssue
    ? [...new Set(selectedIssue.items.map((i) => i.category))]
    : [];
  const availableSources = selectedIssue
    ? [...new Set(selectedIssue.items.map((i) => i.source))]
    : [];

  return (
    <main className="min-h-screen bg-slate-50">
      {/* ─── Header ─────────────────────────────────────── */}
      <div className="hero-gradient">
        <div className="max-w-4xl mx-auto px-6 pt-16 pb-20 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-white/60 hover:text-white text-sm mb-6 transition"
          >
            ← Back to DevPulse
          </Link>
          <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-4">
            📰 Newsletter Archive
          </h1>
          <p className="text-lg text-white/70 max-w-xl mx-auto">
            Every issue we&apos;ve sent, in one place. Search, filter, and revisit past picks.
          </p>
        </div>
      </div>

      {/* ─── Content ────────────────────────────────────── */}
      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Search & Filter Bar */}
        {!loading && !error && issues.length > 0 && (
          <div className="mb-8 space-y-4">
            {/* Search + Sort row */}
            <div className="flex flex-col sm:flex-row gap-3">
              {/* Search input */}
              <div className="relative flex-1">
                <svg
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                <input
                  type="text"
                  placeholder="Search issues or items..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>

              {/* Sort dropdown */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'date' | 'items')}
                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
              >
                <option value="date">📅 Newest first</option>
                <option value="items">📊 Most items</option>
              </select>
            </div>

            {/* Category filter chips (shown when issue is expanded) */}
            {selectedIssue && availableCategories.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Category:</span>
                <button
                  onClick={() => setSelectedCategory(null)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                    selectedCategory === null
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All
                </button>
                {availableCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(selectedCategory === cat ? null : cat)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                      selectedCategory === cat
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {CATEGORY_EMOJI[cat] ?? '📰'} {cat}
                  </button>
                ))}
              </div>
            )}

            {/* Source filter chips (shown when issue is expanded) */}
            {selectedIssue && availableSources.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Source:</span>
                <button
                  onClick={() => setSelectedSource(null)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                    selectedSource === null
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All
                </button>
                {availableSources.map((src) => (
                  <button
                    key={src}
                    onClick={() => setSelectedSource(selectedSource === src ? null : src)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                      selectedSource === src
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {SOURCE_LABELS[src] ?? src}
                  </button>
                ))}
              </div>
            )}

            {/* Active filters indicator + clear button */}
            {hasActiveFilters && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">
                  {filteredIssues.length} of {issues.length} issues
                  {selectedIssue && ` · ${filteredItems.length} items`}
                </span>
                <button
                  onClick={clearFilters}
                  className="text-xs text-brand-600 hover:text-brand-700 font-medium transition"
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>
        )}

        {loading && (
          <div className="text-center py-20">
            <div className="inline-flex items-center gap-3 text-slate-400">
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Loading issues...
            </div>
          </div>
        )}

        {error && (
          <div className="text-center py-20">
            <p className="text-slate-400 text-lg">{error}</p>
            <p className="text-slate-300 text-sm mt-2">
              Issues are saved when the newsletter pipeline runs.
            </p>
          </div>
        )}

        {!loading && !error && issues.length === 0 && (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">📭</div>
            <h2 className="text-2xl font-bold text-slate-700 mb-2">
              No issues yet
            </h2>
            <p className="text-slate-400 max-w-md mx-auto">
              The archive will populate as newsletters are generated. Run the pipeline or wait for the next scheduled send.
            </p>
            <div className="mt-8 code-block inline-block text-left">
              <code className="text-green-400">$ npm run generate -- --dry-run</code>
            </div>
          </div>
        )}

        {!loading && issues.length > 0 && filteredIssues.length === 0 && (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">🔍</div>
            <h2 className="text-xl font-bold text-slate-700 mb-2">
              No matching issues
            </h2>
            <p className="text-slate-400 max-w-md mx-auto mb-4">
              Try adjusting your search or filters.
            </p>
            <button
              onClick={clearFilters}
              className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 transition"
            >
              Clear all filters
            </button>
          </div>
        )}

        {!loading && filteredIssues.length > 0 && (
          <div className="space-y-4">
            {filteredIssues.map((issue) => (
              <div key={issue.number}>
                <button
                  onClick={() =>
                    selectedIssue?.number === issue.number
                      ? setSelectedIssue(null)
                      : loadIssue(issue.number)
                  }
                  className={`w-full text-left p-6 rounded-2xl border transition-all duration-200 ${
                    selectedIssue?.number === issue.number
                      ? 'bg-white border-brand-300 shadow-lg shadow-brand-100/50'
                      : 'bg-white border-slate-200 hover:border-brand-200 hover:shadow-md'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-xs font-bold px-2.5 py-1 bg-brand-50 text-brand-700 rounded-full">
                          #{issue.number}
                        </span>
                        <span className="text-xs text-slate-400">
                          {formatDate(issue.generatedAt)}
                        </span>
                        <span className="text-xs text-slate-300">
                          · {timeAgo(issue.generatedAt)}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 mb-1 truncate">
                        {issue.subject}
                      </h3>
                      <p className="text-sm text-slate-500 line-clamp-1">
                        {issue.preheader}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-medium text-slate-400 bg-slate-50 px-2.5 py-1 rounded-full">
                        {issue.itemCount} items
                      </span>
                      <svg
                        className={`w-5 h-5 text-slate-300 transition-transform duration-200 ${
                          selectedIssue?.number === issue.number ? 'rotate-180' : ''
                        }`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>
                </button>

                {/* Expanded issue details */}
                {selectedIssue?.number === issue.number && (
                  <div className="mt-2 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                    {filteredItems.length === 0 ? (
                      <div className="px-6 py-10 text-center">
                        <p className="text-slate-400 text-sm">
                          No items match the current filters.
                        </p>
                        <button
                          onClick={() => {
                            setSelectedCategory(null);
                            setSelectedSource(null);
                          }}
                          className="mt-2 text-sm text-brand-600 hover:text-brand-700 font-medium"
                        >
                          Clear item filters
                        </button>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {filteredItems.map((item, idx) => (
                          <a
                            key={idx}
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block px-6 py-4 hover:bg-slate-50/50 transition group"
                          >
                            <div className="flex items-center gap-2 mb-1.5">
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
                            <h4 className="font-bold text-slate-900 mb-1 group-hover:text-brand-700 transition">
                              {item.title}
                              <svg className="inline-block w-3.5 h-3.5 ml-1 opacity-0 group-hover:opacity-100 transition" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                              </svg>
                            </h4>
                            <p className="text-sm text-slate-500 leading-relaxed">
                              {item.aiSummary}
                            </p>
                            <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-400">
                              {item.author && <span>by {item.author}</span>}
                              {item.score && <span>⬆ {item.score.toLocaleString()}</span>}
                            </div>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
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
            <Link href="/archive" className="hover:text-slate-600 transition font-medium text-slate-600">Archive</Link>
            <a href="#" className="hover:text-slate-600 transition">RSS</a>
            <a href="#" className="hover:text-slate-600 transition">GitHub</a>
          </div>
        </div>
      </footer>
    </main>
  );
}
