'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { formatDateShort, timeAgoShort } from '@/lib/utils';

// ─── Types ─────────────────────────────────────────────────

interface OpenStats {
  issueNumber: number;
  totalOpens: number;
  uniqueOpensApprox: number;
  lastOpened: string | null;
}

interface GrowthDataPoint {
  date: string;
  newSubscribers: number;
  confirmed: number;
  unsubscribed: number;
  cumulativeCount: number;
}

interface GrowthSummary {
  totalConfirmed: number;
  totalUnsubscribed: number;
  netGrowth: number;
  newThisWeek: number;
  newThisMonth: number;
  growthRate: number;
  averageDaily: number;
}

type TimeRange = 7 | 30 | 90;

// ─── SVG Area Chart Component ──────────────────────────────

function GrowthChart({
  data,
  timeRange,
  onTimeRangeChange,
}: {
  data: GrowthDataPoint[];
  timeRange: TimeRange;
  onTimeRangeChange: (v: TimeRange) => void;
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [mouseX, setMouseX] = useState<number | null>(null);

  const WIDTH = 800;
  const HEIGHT = 280;
  const PADDING_TOP = 24;
  const PADDING_BOTTOM = 36;
  const PADDING_LEFT = 48;
  const PADDING_RIGHT = 16;
  const CHART_W = WIDTH - PADDING_LEFT - PADDING_RIGHT;
  const CHART_H = HEIGHT - PADDING_TOP - PADDING_BOTTOM;

  // Compute chart bounds
  const maxCumulative = Math.max(...data.map((d) => d.cumulativeCount), 1);
  const yMax = Math.ceil(maxCumulative * 1.15); // 15% headroom

  // Y-axis ticks (5 nice round numbers)
  const yTicks = useMemo(() => {
    const ticks: number[] = [];
    const step = Math.max(1, Math.ceil(yMax / 5 / 10) * 10);
    for (let i = 0; i <= 5; i++) {
      ticks.push(Math.min(step * i, yMax));
    }
    return ticks;
  }, [yMax]);

  // Build SVG path for cumulative area (filled) and line
  const areaPath = useMemo(() => {
    if (data.length === 0) return '';
    const parts = data.map((d, i) => {
      const x = PADDING_LEFT + (i / Math.max(data.length - 1, 1)) * CHART_W;
      const y = PADDING_TOP + CHART_H - (d.cumulativeCount / yMax) * CHART_H;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    });
    // Close the path back to the baseline for fill
    const lastX = PADDING_LEFT + CHART_W;
    const baselineY = PADDING_TOP + CHART_H;
    parts.push(`L${lastX.toFixed(1)},${baselineY}`);
    parts.push(`L${PADDING_LEFT},${baselineY}Z`);
    return parts.join(' ');
  }, [data, CHART_W, CHART_H, yMax]);

  // Hover handler — stores actual DOM pixel position for tooltip
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const relX = e.clientX - rect.left;
      // SVG padding offset within the viewBox
      const paddingRatio = PADDING_LEFT / WIDTH;
      const chartWidth = rect.width * (1 - paddingRatio - PADDING_RIGHT / WIDTH);
      const chartStartX = rect.width * paddingRatio;
      const chartX = relX - chartStartX;
      const ratio = Math.max(0, Math.min(1, chartX / chartWidth));
      const index = Math.round(ratio * (data.length - 1));
      setHoveredIndex(Math.max(0, Math.min(data.length - 1, index)));
      setMouseX(relX);
    },
    [data.length]
  );

  const handleMouseLeave = () => {
    setHoveredIndex(null);
    setMouseX(null);
  };

  // Format for tooltip
  const hoverPoint = hoveredIndex !== null ? data[hoveredIndex] : null;

  // Y-axis label format
  const formatY = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v));

  // X-axis labels — show every Nth label to avoid crowding
  const xLabelStep = useMemo(() => {
    const targetLabels = timeRange === 7 ? 7 : timeRange === 30 ? 6 : 8;
    return Math.max(1, Math.floor(data.length / targetLabels));
  }, [data.length, timeRange]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8">
      {/* ─── Header row ──────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Subscriber Growth</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Cumulative confirmed subscribers over the last {timeRange} days
          </p>
        </div>

        {/* Time range toggle */}
        <div className="flex items-center bg-slate-50 rounded-xl p-0.5 border border-slate-200">
          {([7, 30, 90] as TimeRange[]).map((d) => (
            <button
              key={d}
              onClick={() => onTimeRangeChange(d)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
                timeRange === d
                  ? 'bg-white text-brand-700 shadow-sm shadow-brand-200/30'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* ─── Chart ─────────────────────────────────────── */}
      {data.length === 0 ? (
        <div className="h-[280px] flex items-center justify-center text-slate-400 text-sm">
          No growth data yet. Subscribe events will appear here.
        </div>
      ) : (
        <div className="relative">
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="w-full h-auto"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            {/* ── Grid lines ── */}
            {yTicks.map((tick) => {
              const y = PADDING_TOP + CHART_H - (tick / yMax) * CHART_H;
              return (
                <g key={tick}>
                  <line
                    x1={PADDING_LEFT}
                    y1={y}
                    x2={PADDING_LEFT + CHART_W}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeWidth="1"
                  />
                  <text
                    x={PADDING_LEFT - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="text-[11px] fill-slate-400"
                  >
                    {formatY(tick)}
                  </text>
                </g>
              );
            })}

            {/* ── Baseline ── */}
            <line
              x1={PADDING_LEFT}
              y1={PADDING_TOP + CHART_H}
              x2={PADDING_LEFT + CHART_W}
              y2={PADDING_TOP + CHART_H}
              stroke="#cbd5e1"
              strokeWidth="1"
            />

            {/* ── Area fill (gradient) ── */}
            <defs>
              <linearGradient id="growthGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0c93e7" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#0c93e7" stopOpacity="0.02" />
              </linearGradient>
              <linearGradient id="growthGradHover" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#36adf6" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#36adf6" stopOpacity="0.05" />
              </linearGradient>
            </defs>

            {/* ── Area ── */}
            <path d={areaPath} fill="url(#growthGrad)" />

            {/* ── Line ── */}
            <path
              d={
                data
                  .map((d, i) => {
                    const x = PADDING_LEFT + (i / Math.max(data.length - 1, 1)) * CHART_W;
                    const y = PADDING_TOP + CHART_H - (d.cumulativeCount / yMax) * CHART_H;
                    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
                  })
                  .join(' ')
              }
              fill="none"
              stroke="#0c93e7"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* ── Data dots ── */}
            {data.map((d, i) => {
              const x = PADDING_LEFT + (i / Math.max(data.length - 1, 1)) * CHART_W;
              const y = PADDING_TOP + CHART_H - (d.cumulativeCount / yMax) * CHART_H;
              const isHovered = i === hoveredIndex;
              return (
                <circle
                  key={d.date}
                  cx={x}
                  cy={y}
                  r={isHovered ? 5 : 0}
                  fill="#0c93e7"
                  stroke="#ffffff"
                  strokeWidth="2"
                  className="transition-all duration-150"
                  style={{ cursor: 'pointer' }}
                />
              );
            })}

            {/* ── X-axis labels ── */}
            {data.map((d, i) => {
              // Only show select labels to avoid crowding on mobile
              if (i % xLabelStep !== 0 && i !== data.length - 1) return null;
              const x = PADDING_LEFT + (i / Math.max(data.length - 1, 1)) * CHART_W;
              const display = timeRange === 7
                ? formatDateShort(d.date)
                : d.date.slice(5); // MM-DD
              return (
                <text
                  key={d.date}
                  x={x}
                  y={PADDING_TOP + CHART_H + 20}
                  textAnchor="middle"
                  className="text-[10px] fill-slate-400"
                >
                  {display}
                </text>
              );
            })}
          </svg>

          {/* ── Tooltip — positioned by actual mouse pixel ── */}
          {hoverPoint && mouseX !== null && (
            <div
              className="absolute pointer-events-none bg-white border border-slate-200 rounded-xl shadow-lg p-3 min-w-[160px]"
              style={{
                left: `${mouseX}px`,
                top: '-48px',
                transform: 'translateX(-50%)',
              }}
            >
              <div className="text-xs font-semibold text-slate-500 mb-1.5">
                {formatDateShort(hoverPoint.date)}
              </div>
              <div className="space-y-1 text-xs">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-slate-500">Total</span>
                  <span className="font-bold text-slate-900">
                    {hoverPoint.cumulativeCount.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-emerald-600">New</span>
                  <span className="font-semibold text-slate-900">
                    +{hoverPoint.newSubscribers}
                  </span>
                </div>
                {hoverPoint.unsubscribed > 0 && (
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-red-500">Unsubscribed</span>
                    <span className="font-semibold text-slate-900">
                      -{hoverPoint.unsubscribed}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Dashboard Page ───────────────────────────────────

export default function DashboardPage() {
  const [stats, setStats] = useState<OpenStats[]>([]);
  const [subscriberCount, setSubscriberCount] = useState(0);
  const [growthData, setGrowthData] = useState<GrowthDataPoint[]>([]);
  const [growthSummary, setGrowthSummary] = useState<GrowthSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [growthLoading, setGrowthLoading] = useState(true);
  const [error, setError] = useState('');
  const [timeRange, setTimeRange] = useState<TimeRange>(30);

  // ─── Fetch opens + subscriber count ──────────────────
  useEffect(() => {
    Promise.all([
      fetch('/api/track/opens').then((r) => r.json()),
      fetch('/api/subscribe').then((r) => r.json()),
    ])
      .then(([opensData, subsData]) => {
        setStats(opensData.issues ?? []);
        setSubscriberCount(subsData.confirmed ?? 0);
        setLoading(false);
      })
      .catch(() => {
        setError('Failed to load dashboard data');
        setLoading(false);
      });
  }, []);

  // ─── Fetch growth data ───────────────────────────────
  useEffect(() => {
    setGrowthLoading(true);
    fetch(`/api/subscribe/growth?days=${timeRange}`)
      .then((r) => r.json())
      .then((data) => {
        setGrowthData(data.daily ?? []);
        setGrowthSummary(data.summary ?? null);
        setGrowthLoading(false);
      })
      .catch(() => {
        setGrowthLoading(false);
      });
  }, [timeRange]);

  // Calculate summary stats
  const totalOpens = stats.reduce((sum, s) => sum + s.totalOpens, 0);
  const avgOpens = stats.length > 0 ? Math.round(totalOpens / stats.length) : 0;
  const maxOpens = Math.max(...stats.map((s) => s.totalOpens), 1);
  const openRate =
    subscriberCount > 0
      ? ((stats.reduce((s, i) => s + i.uniqueOpensApprox, 0) /
          Math.max(subscriberCount, 1)) *
          100).toFixed(1)
      : '—';

  return (
    <main className="min-h-screen bg-slate-50">
      {/* ─── Header ─────────────────────────────────── */}
      <div className="hero-gradient">
        <div className="max-w-6xl mx-auto px-6 pt-16 pb-20 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-white/60 hover:text-white text-sm mb-6 transition"
          >
            ← Back to DevPulse
          </Link>
          <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-4">
            📊 Dashboard
          </h1>
          <p className="text-lg text-white/70 max-w-xl mx-auto">
            Newsletter performance at a glance. Subscriber growth, open rates, and engagement trends.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-12">
        {loading && (
          <div className="text-center py-20">
            <div className="inline-flex items-center gap-3 text-slate-400">
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Loading dashboard...
            </div>
          </div>
        )}

        {error && (
          <div className="text-center py-20">
            <p className="text-slate-400 text-lg">{error}</p>
          </div>
        )}

        {!loading && !error && (
          <>
            {/* ─── Summary Cards ─────────────────────── */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 text-center">
                <div className="text-2xl md:text-3xl font-extrabold text-brand-600 mb-1">
                  {subscriberCount.toLocaleString()}
                </div>
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Confirmed Subs
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 text-center">
                <div className="text-2xl md:text-3xl font-extrabold text-emerald-600 mb-1">
                  {growthSummary ? `+${growthSummary.newThisWeek}` : '—'}
                </div>
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  New This Week
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 text-center">
                <div className="flex items-baseline justify-center gap-1">
                  <span className="text-2xl md:text-3xl font-extrabold text-amber-600 mb-1">
                    {growthSummary ? `${growthSummary.growthRate >= 0 ? '+' : ''}${growthSummary.growthRate.toFixed(0)}%` : '—'}
                  </span>
                </div>
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Growth Rate
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 text-center">
                <div className="text-2xl md:text-3xl font-extrabold text-purple-600 mb-1">
                  {stats.length}
                </div>
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Issues Sent
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 text-center">
                <div className="text-2xl md:text-3xl font-extrabold text-rose-600 mb-1">
                  {openRate === '—' ? '—' : `${openRate}%`}
                </div>
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Avg Open Rate
                </div>
              </div>
            </div>

            {/* ─── Growth Chart ──────────────────────── */}
            <div className="mb-8">
              {growthLoading ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-sm">
                  Loading growth data...
                </div>
              ) : (
                <GrowthChart
                  data={growthData}
                  timeRange={timeRange}
                  onTimeRangeChange={setTimeRange}
                />
              )}
            </div>

            {/* ─── Growth Summary Micro-Cards ────────── */}
            {growthSummary && growthData.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
                <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-lg shrink-0">
                    📈
                  </div>
                  <div>
                    <div className="text-lg font-bold text-slate-900">
                      {growthSummary.averageDaily.toFixed(1)}
                    </div>
                    <div className="text-xs text-slate-400">Avg daily growth</div>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center text-lg shrink-0">
                    📬
                  </div>
                  <div>
                    <div className="text-lg font-bold text-slate-900">
                      {growthSummary.newThisMonth.toLocaleString()}
                    </div>
                    <div className="text-xs text-slate-400">New this month</div>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-lg shrink-0">
                    👋
                  </div>
                  <div>
                    <div className="text-lg font-bold text-slate-900">
                      {growthSummary.totalUnsubscribed.toLocaleString()}
                    </div>
                    <div className="text-xs text-slate-400">Total unsubscribed</div>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-lg shrink-0">
                    🚀
                  </div>
                  <div>
                    <div className="text-lg font-bold text-slate-900">
                      {growthSummary.netGrowth > 0 ? `+${growthSummary.netGrowth}` : growthSummary.netGrowth}
                    </div>
                    <div className="text-xs text-slate-400">Net growth ({timeRange}d)</div>
                  </div>
                </div>
              </div>
            )}

            {/* ─── Opens per Issue Chart ─────────────── */}
            {stats.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 mb-12">
                <h2 className="text-xl font-bold text-slate-900 mb-2">
                  Opens per Issue
                </h2>
                <p className="text-sm text-slate-400 mb-8">
                  Email opens tracked via privacy-respecting pixel. Unique opens are approximate (deduped by hour).
                </p>

                <div className="space-y-4">
                  {stats.map((issue) => {
                    const barWidth = maxOpens > 0 ? (issue.totalOpens / maxOpens) * 100 : 0;
                    const uniqueBarWidth = maxOpens > 0 ? (issue.uniqueOpensApprox / maxOpens) * 100 : 0;

                    return (
                      <div key={issue.issueNumber} className="group">
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold px-2 py-0.5 bg-brand-50 text-brand-700 rounded-full">
                              #{issue.issueNumber}
                            </span>
                            {issue.lastOpened && (
                              <span className="text-xs text-slate-400">
                                Last opened {timeAgoShort(issue.lastOpened)}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-4 text-xs">
                            <span className="text-slate-500">
                              <span className="inline-block w-2 h-2 rounded-full bg-brand-500 mr-1" />
                              {issue.totalOpens} total
                            </span>
                            <span className="text-slate-500">
                              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-1" />
                              {issue.uniqueOpensApprox} unique
                            </span>
                          </div>
                        </div>

                        {/* Stacked bar */}
                        <div className="relative h-8 bg-slate-50 rounded-lg overflow-hidden">
                          <div
                            className="absolute inset-y-0 left-0 bg-brand-100 rounded-lg transition-all duration-500"
                            style={{ width: `${barWidth}%` }}
                          />
                          <div
                            className="absolute inset-y-0 left-0 bg-brand-500 rounded-lg transition-all duration-500"
                            style={{ width: `${uniqueBarWidth}%` }}
                          />
                          <div className="absolute inset-0 flex items-center px-3">
                            <span className="text-xs font-semibold text-slate-700">
                              {issue.totalOpens > 0 ? `${issue.totalOpens} opens` : 'No opens yet'}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center gap-6 mt-6 pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="inline-block w-3 h-3 rounded bg-brand-500" />
                    Unique opens (approx)
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="inline-block w-3 h-3 rounded bg-brand-100" />
                    Total opens (includes re-opens)
                  </div>
                </div>
              </div>
            )}

            {/* ─── Empty State ────────────────────────── */}
            {stats.length === 0 && (
              <div className="text-center py-20">
                <div className="text-6xl mb-4">📭</div>
                <h2 className="text-2xl font-bold text-slate-700 mb-2">
                  No open data yet
                </h2>
                <p className="text-slate-400 max-w-md mx-auto mb-6">
                  Open rates will appear here once you send your first newsletter. Each email includes a privacy-respecting tracking pixel.
                </p>
                <div className="code-block inline-block text-left">
                  <code className="text-green-400">$ npm run generate -- --dry-run</code>
                </div>
              </div>
            )}

            {/* ─── Detailed Stats Table ──────────────── */}
            {stats.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="px-8 py-5 border-b border-slate-100">
                  <h2 className="text-lg font-bold text-slate-900">
                    Detailed Stats
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="text-left px-8 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Issue</th>
                        <th className="text-right px-6 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Opens</th>
                        <th className="text-right px-6 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Unique Opens</th>
                        <th className="text-right px-6 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Open Rate</th>
                        <th className="text-right px-8 py-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">Last Opened</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {stats.map((issue) => {
                        const rate =
                          subscriberCount > 0
                            ? ((issue.uniqueOpensApprox / subscriberCount) * 100).toFixed(1)
                            : '—';
                        return (
                          <tr key={issue.issueNumber} className="hover:bg-slate-50/50 transition">
                            <td className="px-8 py-4">
                              <Link
                                href={`/archive/${issue.issueNumber}`}
                                className="font-semibold text-brand-600 hover:text-brand-700 transition"
                              >
                                Issue #{issue.issueNumber}
                              </Link>
                            </td>
                            <td className="px-6 py-4 text-right text-sm font-medium text-slate-700">
                              {issue.totalOpens.toLocaleString()}
                            </td>
                            <td className="px-6 py-4 text-right text-sm font-medium text-slate-700">
                              {issue.uniqueOpensApprox.toLocaleString()}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <span
                                className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                  rate === '—'
                                    ? 'bg-slate-100 text-slate-400'
                                    : parseFloat(rate) >= 40
                                    ? 'bg-emerald-50 text-emerald-600'
                                    : parseFloat(rate) >= 20
                                    ? 'bg-amber-50 text-amber-600'
                                    : 'bg-red-50 text-red-600'
                                }`}
                              >
                                {rate}%
                              </span>
                            </td>
                            <td className="px-8 py-4 text-right text-xs text-slate-400">
                              {issue.lastOpened ? (
                                <>
                                  {formatDateShort(issue.lastOpened)}
                                  <span className="ml-1 text-slate-300">
                                    ({timeAgoShort(issue.lastOpened)})
                                  </span>
                                </>
                              ) : (
                                '—'
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ─── Footer ─────────────────────────────────── */}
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
            <Link href="/dashboard" className="hover:text-slate-600 transition font-medium text-slate-600">Dashboard</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
