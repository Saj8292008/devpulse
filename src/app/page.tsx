'use client';

import { useState, useEffect } from 'react';

const FEATURES = [
  {
    icon: '🤖',
    title: 'AI-Curated',
    description: 'GPT-4o scans 100+ sources and picks only the tools worth your time.',
  },
  {
    icon: '⚡',
    title: 'Zero Noise',
    description: 'Every item scored 1-10 by AI. Only 7+ make the cut. No filler.',
  },
  {
    icon: '🔗',
    title: 'Multi-Source',
    description: 'Hacker News, GitHub Trending, dev.to, Reddit, and more — all in one place.',
  },
  {
    icon: '📬',
    title: 'Weekly Delivery',
    description: 'Every Tuesday morning. Fresh tools, zero inbox fatigue.',
  },
  {
    icon: '🆓',
    title: 'Always Free',
    description: 'No paywalls, no premium tiers. Great dev content should be free.',
  },
  {
    icon: '🔒',
    title: 'No Tracking',
    description: 'No pixel tracking, no analytics on your reading. Just email.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'What is DevPulse?',
    a: 'DevPulse is a free, AI-powered newsletter that curates the best developer tools, libraries, frameworks, and resources every week. We scan Hacker News, GitHub Trending, dev.to, Reddit, and Product Hunt, then use GPT-4 to score and summarize only the items worth your time.',
  },
  {
    q: 'How often is DevPulse sent?',
    a: 'DevPulse is delivered every Tuesday morning. Each issue contains 6-8 handpicked developer tools and articles, scored 1-10 by AI for relevance and usefulness.',
  },
  {
    q: 'Is DevPulse free?',
    a: 'Yes, DevPulse is completely free. There are no paywalls, no premium tiers, and no tracking pixels. Great developer content should be accessible to everyone.',
  },
  {
    q: 'What sources does DevPulse scan?',
    a: 'DevPulse aggregates content from five major developer sources: Hacker News, GitHub Trending, dev.to, Reddit (programming, webdev, devops, javascript, python), and Product Hunt. New sources are added regularly.',
  },
  {
    q: 'How does the AI curation work?',
    a: 'Each piece of content is scored by GPT-4 on a 1-10 scale based on developer relevance, novelty, and practical value. Only items scoring 7 or higher make it into the newsletter. The AI also writes a punchy one-line summary for each item.',
  },
  {
    q: 'Can I unsubscribe from DevPulse?',
    a: 'Absolutely. Every email includes a one-click unsubscribe link. You can also manage your subscription preferences through the unsubscribe page. No questions asked.',
  },
];

const PREVIEW_ISSUE = {
  number: 42,
  items: [
    { emoji: '🛠️', label: 'New Tool', title: 'Bun 2.0 — The Runtime That Replaced Everything', summary: 'Native TypeScript, built-in bundler, and 4x faster npm installs. The one runtime to rule them all.', score: 9.5 },
    { emoji: '🚀', label: 'Release', title: 'TypeScript 6.0 Preview — Pattern Matching Lands', summary: 'Finally: exhaustive pattern matching in TS. No more switch/case spaghetti.', score: 9.2 },
    { emoji: '📚', label: 'Tutorial', title: 'Building a RAG Pipeline in 50 Lines of Python', summary: 'From zero to retrieval-augmented generation. Includes code you can steal.', score: 8.8 },
    { emoji: '📦', label: 'Resource', title: 'Shadcn/ui now supports Vue and Svelte', summary: 'The component library that took over React is now framework-agnostic.', score: 8.5 },
    { emoji: '📰', label: 'News', title: 'Vercel Acquires Turborepo for $500M', summary: 'Monorepo tooling gets a massive investment. What it means for your build pipeline.', score: 7.2 },
  ],
};

function FaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden transition-all duration-200 hover:border-brand-200">
      <button
        onClick={() => setOpen(!open)}
        className="w-full text-left px-6 py-5 flex items-center justify-between gap-4"
        aria-expanded={open}
      >
        <span className="font-semibold text-slate-900 text-base">{question}</span>
        <svg
          className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      <div
        className={`overflow-hidden transition-all duration-300 ${open ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'}`}
      >
        <p className="px-6 pb-5 text-sm text-slate-500 leading-relaxed">
          {answer}
        </p>
      </div>
    </div>
  );
}

export default function Home() {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [subscriberCount, setSubscriberCount] = useState(0);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    fetch('/api/subscribe')
      .then((r) => r.json())
      .then((d) => setSubscriberCount(d.confirmed ?? 0))
      .catch(() => {});

    // Check URL params for post-redirect messaging
    const params = new URLSearchParams(window.location.search);
    if (params.get('confirmed') === 'true') {
      setBanner({ type: 'success', message: 'You\'re confirmed! 🎉 Welcome to DevPulse. Check your inbox for a welcome email.' });
      // Clean the URL
      window.history.replaceState({}, '', '/');
    } else if (params.get('unsubscribed') === 'true') {
      setBanner({ type: 'success', message: 'Successfully unsubscribed. Sorry to see you go! 👋' });
      window.history.replaceState({}, '', '/');
    } else if (params.get('error') === 'invalid-confirmation-token') {
      setBanner({ type: 'error', message: 'This confirmation link is invalid or expired. Please try subscribing again.' });
      window.history.replaceState({}, '', '/');
    }
  }, []);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setStatus('loading');
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name: name || undefined }),
      });
      const data = await res.json();

      if (data.success) {
        setStatus('success');
        setMessage(data.message);
        setEmail('');
        setName('');
      } else {
        setStatus('error');
        setMessage(data.message || data.error || 'Something went wrong');
      }
    } catch {
      setStatus('error');
      setMessage('Network error. Please try again.');
    }
  };

  return (
    <main className="min-h-screen">
      {/* ─── Hero Section ───────────────────────────────── */}
      <section className="hero-gradient relative overflow-hidden">
        {/* Decorative grid pattern */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)',
          backgroundSize: '30px 30px',
        }} />

        <div className="relative max-w-4xl mx-auto px-6 pt-20 pb-24 md:pt-32 md:pb-36 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm text-white/80 text-sm font-medium mb-8 border border-white/10">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            {subscriberCount > 0
              ? `${subscriberCount.toLocaleString()} developers subscribed`
              : 'Join the waitlist — launching soon'}
          </div>

          <h1 className="text-5xl md:text-7xl font-extrabold text-white leading-[1.1] mb-6 tracking-tight">
            The best dev tools.
            <br />
            <span className="text-brand-300">Curated by AI.</span>
          </h1>

          <p className="text-lg md:text-xl text-white/70 max-w-2xl mx-auto mb-10 leading-relaxed">
            Every week, we scan{' '}
            <span className="text-white/90 font-medium">Hacker News, GitHub Trending, dev.to, Reddit</span>{' '}
            and more — then use AI to score and summarize only the tools worth your time.{' '}
            <span className="text-white/90 font-medium">No noise. No spam.</span>
          </p>

          {/* Subscribe Form */}
          <form onSubmit={handleSubscribe} className="max-w-md mx-auto">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                placeholder="First name (optional)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="flex-1 px-4 py-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 text-white placeholder-white/40 text-sm focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-transparent transition"
              />
              <input
                type="email"
                placeholder="you@company.dev"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="flex-1 px-4 py-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 text-white placeholder-white/40 text-sm focus:outline-none focus:ring-2 focus:ring-white/30 focus:border-transparent transition"
              />
            </div>
            <button
              type="submit"
              disabled={status === 'loading'}
              className="pulse-glow w-full mt-4 px-8 py-3.5 rounded-xl bg-white text-brand-700 font-bold text-base hover:bg-brand-50 focus:outline-none focus:ring-2 focus:ring-white/50 disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200"
            >
              {status === 'loading' ? (
                <span className="inline-flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Subscribing...
                </span>
              ) : status === 'success' ? (
                <span className="check-pop inline-flex items-center gap-2">✅ {message}</span>
              ) : (
                'Subscribe — it\'s free'
              )}
            </button>
            {status === 'error' && (
              <p className="mt-2 text-sm text-red-300">{message}</p>
            )}
            <p className="mt-3 text-xs text-white/40">
              Free forever · No spam · Unsubscribe anytime
            </p>
          </form>
        </div>

        {/* Wave divider */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
            <path d="M0 60L48 53.3C96 46.7 192 33.3 288 26.7C384 20 480 20 576 26.7C672 33.3 768 46.7 864 46.7C960 46.7 1056 33.3 1152 26.7C1248 20 1344 20 1392 20L1440 20V60H0Z" fill="var(--background)" />
          </svg>
        </div>
      </section>

      {/* ─── Confirmation / Status Banner ───────────────── */}
      {banner && (
        <div className="max-w-2xl mx-auto px-6 pt-8">
          <div
            className={`flex items-start gap-3 px-5 py-4 rounded-2xl text-sm font-medium animate-fade-in ${
              banner.type === 'success'
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : 'bg-red-50 border border-red-200 text-red-800'
            }`}
          >
            <span className="text-lg shrink-0 mt-0.5">
              {banner.type === 'success' ? '✅' : '⚠️'}
            </span>
            <span className="flex-1">{banner.message}</span>
            <button
              onClick={() => setBanner(null)}
              className="shrink-0 opacity-60 hover:opacity-100 transition"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* ─── Features Grid ──────────────────────────────── */}
      <section className="max-w-5xl mx-auto px-6 py-20">
        <h2 className="text-3xl md:text-4xl font-bold text-center mb-4">
          Why DevPulse?
        </h2>
        <p className="text-center text-slate-500 mb-12 max-w-xl mx-auto">
          We do the hard work so you don&apos;t have to scroll through a hundred tabs every morning.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="group p-6 rounded-2xl bg-white border border-slate-200 hover:border-brand-300 hover:shadow-lg hover:shadow-brand-100/50 transition-all duration-300"
            >
              <div className="text-3xl mb-4 group-hover:scale-110 transition-transform duration-300">
                {feature.icon}
              </div>
              <h3 className="text-lg font-bold mb-2">{feature.title}</h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ─── Preview Section ────────────────────────────── */}
      <section className="max-w-3xl mx-auto px-6 py-20">
        <h2 className="text-3xl md:text-4xl font-bold text-center mb-4">
          Peek inside an issue
        </h2>
        <p className="text-center text-slate-500 mb-12">
          Here&apos;s what a typical DevPulse issue looks like.
        </p>

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          {/* Preview header */}
          <div className="bg-gradient-to-r from-brand-600 to-brand-700 px-8 py-6">
            <div className="text-white/60 text-xs font-semibold tracking-wider uppercase mb-1">
              Issue #{PREVIEW_ISSUE.number}
            </div>
            <h3 className="text-white text-xl font-bold">
              ⚡ This Week: Bun 2.0, TS Pattern Matching &amp; More
            </h3>
          </div>

          {/* Preview items */}
          <div className="divide-y divide-slate-100">
            {PREVIEW_ISSUE.items.map((item) => (
              <div key={item.title} className="px-8 py-5 hover:bg-slate-50/50 transition">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 rounded-full text-slate-600">
                    {item.emoji} {item.label}
                  </span>
                  {item.score >= 9 && (
                    <span className="text-xs font-bold px-2 py-0.5 bg-amber-50 text-amber-600 rounded-full">
                      🔥 TOP PICK
                    </span>
                  )}
                  <span className="ml-auto text-xs text-brand-600 font-semibold">
                    {item.score}/10
                  </span>
                </div>
                <h4 className="font-bold text-slate-900 mb-1">{item.title}</h4>
                <p className="text-sm text-slate-500 leading-relaxed">{item.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FAQ Section ────────────────────────────────── */}
      <section className="max-w-3xl mx-auto px-6 py-20">
        <h2 className="text-3xl md:text-4xl font-bold text-center mb-4">
          Frequently asked questions
        </h2>
        <p className="text-center text-slate-500 mb-12">
          Everything you need to know about DevPulse.
        </p>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => (
            <FaqItem key={idx} question={item.q} answer={item.a} />
          ))}
        </div>
      </section>

      {/* ─── Bottom CTA ─────────────────────────────────── */}
      <section className="max-w-2xl mx-auto px-6 py-20 text-center">
        <div className="p-10 rounded-3xl bg-gradient-to-br from-brand-50 to-brand-100/50 border border-brand-200">
          <h2 className="text-2xl md:text-3xl font-bold mb-3">
            Stop scrolling. Start shipping. 🚀
          </h2>
          <p className="text-slate-500 mb-6 max-w-md mx-auto">
            Join thousands of developers who get the best tools delivered to their inbox every week.
          </p>
          <form onSubmit={handleSubscribe} className="max-w-sm mx-auto flex gap-3">
            <input
              type="email"
              placeholder="you@company.dev"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="flex-1 px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition"
            />
            <button
              type="submit"
              disabled={status === 'loading'}
              className="px-6 py-3 rounded-xl bg-brand-600 text-white font-bold text-sm hover:bg-brand-700 disabled:opacity-50 transition-colors"
            >
              Subscribe
            </button>
          </form>
        </div>
      </section>

      {/* ─── Footer ─────────────────────────────────────── */}
      <footer className="border-t border-slate-200 py-8">
        <div className="max-w-5xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-slate-400">
          <div className="flex items-center gap-2">
            <span className="text-lg">⚡</span>
            <span className="font-semibold text-slate-600">DevPulse</span>
            <span>· AI-powered dev newsletter</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="/archive" className="hover:text-slate-600 transition">Archive</a>
            <a href="/api/rss" className="hover:text-slate-600 transition" target="_blank">RSS</a>
            <a href="#" className="hover:text-slate-600 transition">GitHub</a>
          </div>
        </div>
      </footer>
    </main>
  );
}
