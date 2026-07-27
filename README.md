# ⚡ DevPulse — AI-Powered Developer Tools Newsletter

> Fully automated developer tools newsletter. AI scans 100+ sources, scores them 1-10, and delivers only the best tools to your subscribers — every week.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Pipeline (runs weekly)                 │
│                                                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────┐  │
│  │ Hacker   │  │ GitHub   │  │ dev.to   │  │ Reddit │  │
│  │ News API │  │ Trending │  │ RSS Feed │  │ JSON   │  │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └───┬────┘  │
│       │             │             │             │        │
│       └─────────────┴──────┬──────┴─────────────┘        │
│                            ▼                             │
│                   ┌────────────────┐                     │
│                   │   Aggregator   │  Deduplicate + sort │
│                   └───────┬────────┘                     │
│                           ▼                              │
│                   ┌────────────────┐                     │
│                   │  AI Curator    │  GPT-4o scores 1-10 │
│                   │  (OpenAI API)  │  + writes summaries │
│                   └───────┬────────┘                     │
│                           ▼                              │
│                   ┌────────────────┐                     │
│                   │  HTML Builder  │  Responsive email   │
│                   └───────┬────────┘                     │
│                           ▼                              │
│                   ┌────────────────┐                     │
│                   │  Resend API    │  Batch send to all  │
│                   │  (Email)       │  confirmed subs     │
│                   └────────────────┘                     │
└─────────────────────────────────────────────────────────┘
```

## 🚀 Quick Start

### 1. Install dependencies

```bash
cd devpulse
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env.local
```

Then fill in your API keys:

| Variable | Source | Purpose |
|----------|--------|---------|
| `OPENAI_API_KEY` | [platform.openai.com](https://platform.openai.com/api-keys) | AI content curation |
| `RESEND_API_KEY` | [resend.com](https://resend.com/api-keys) | Email delivery |
| `UPSTASH_REDIS_REST_URL` | [upstash.com](https://console.upstash.com) | Subscriber database |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash console | Subscriber database |
| `CRON_SECRET` | Generate with `openssl rand -hex 32` | Protects cron endpoint |

### 3. Run locally

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to see the landing page.

### 4. Generate a newsletter (preview)

```bash
# Generate without sending (dry run)
npm run generate -- --dry-run

# Send test email to yourself
npm run send-test -- --email you@email.com

# Or preview in browser at:
# http://localhost:3000/api/newsletter/generate
```

### 5. Deploy to Vercel

```bash
npx vercel --prod
```

The cron job is configured in `vercel.json` to run **every Tuesday at 8am UTC**.

## 📁 Project Structure

```
devpulse/
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Root layout + metadata
│   │   ├── page.tsx                # Landing page with subscribe form
│   │   ├── globals.css             # Tailwind + custom animations
│   │   └── api/
│   │       ├── cron/route.ts       # Vercel cron trigger
│   │       ├── subscribe/route.ts  # Subscribe/unsubscribe API
│   │       ├── unsubscribe/route.ts
│   │       └── newsletter/
│   │           └── generate/route.ts  # Manual newsletter generation
│   ├── lib/
│   │   ├── sources/
│   │   │   ├── index.ts            # Content aggregator
│   │   │   ├── hackernews.ts       # HN API fetcher
│   │   │   ├── github.ts           # GitHub Trending fetcher
│   │   │   ├── devto.ts            # dev.to RSS fetcher
│   │   │   └── reddit.ts           # Reddit JSON API fetcher
│   │   ├── ai/
│   │   │   └── curator.ts          # OpenAI curation engine
│   │   ├── email/
│   │   │   └── sender.ts           # Resend email delivery
│   │   ├── template/
│   │   │   └── newsletter.ts       # HTML email template
│   │   └── db/
│   │       └── subscribers.ts      # Upstash Redis subscriber DB
│   ├── scripts/
│   │   └── generate-newsletter.ts  # Main pipeline script
│   └── types/
│       └── index.ts                # TypeScript type definitions
├── vercel.json                     # Vercel deployment + cron config
├── tailwind.config.ts              # Tailwind CSS config
├── postcss.config.js
├── .env.example
└── package.json
```

## 🔧 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/subscribe` | Subscribe to newsletter |
| `GET` | `/api/subscribe` | Get subscriber count |
| `GET` | `/api/unsubscribe?token=xxx` | Unsubscribe via link |
| `GET` | `/api/cron` | Trigger newsletter generation (cron-protected) |
| `POST` | `/api/newsletter/generate` | Manually generate newsletter |
| `GET` | `/api/newsletter/generate` | Preview latest newsletter HTML |

## 📊 Content Sources

| Source | Method | Data |
|--------|--------|------|
| Hacker News | Firebase API | Top stories with URLs |
| GitHub Trending | Community API + GitHub Search fallback | Trending repos |
| dev.to | RSS Feed | Top articles |
| Reddit | Public JSON API | Top posts from dev subreddits |

## 🤖 AI Pipeline

1. **Aggregate**: Fetch ~100 items from all sources in parallel
2. **Deduplicate**: Remove duplicate URLs across sources
3. **Score**: GPT-4o-mini rates each item 1-10 on developer relevance
4. **Summarize**: AI writes a punchy one-line summary for each
5. **Select**: Keep only items scoring 7+ (typically 6-8 per issue)
6. **Generate**: Build responsive HTML email template
7. **Send**: Batch deliver to all confirmed subscribers via Resend

## ⚙️ Customization

### Add a new content source

1. Create `src/lib/sources/my-source.ts`
2. Export a function returning `RawContent[]`
3. Add it to `src/lib/sources/index.ts`
4. Import and add to the `Promise.allSettled` array

### Change newsletter schedule

Edit the cron expression in `vercel.json`:

```json
"schedule": "0 8 * * 2"  // Every Tuesday at 8am UTC
```

### Adjust AI scoring threshold

In `src/lib/ai/curator.ts`, change the `maxItems` parameter or filter threshold:

```typescript
// In runPipeline(), change maxItems:
const curated = await curateContent(rawContent, 10); // Top 10 items
```

## 💰 Costs (Estimated)

| Service | Free Tier | Cost at Scale |
|---------|-----------|---------------|
| OpenAI (GPT-4o-mini) | $5 credit | ~$0.01/issue |
| Resend | 100 emails/day | $20/mo for 50k emails |
| Upstash Redis | 10k commands/day | $10/mo for production |
| Vercel | 100 GB-hrs | $20/mo Pro plan |
| **Total** | **$0/mo for < 100 subs** | **~$20-50/mo at scale** |

## 📝 License

MIT — do whatever you want with it.
