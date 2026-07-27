import OpenAI from 'openai';
import type { RawContent, CuratedContent, ContentCategory } from '@/types';

// Configure the OpenAI client for either OpenAI or a local model (Ollama/LM Studio).
//   OPENAI_API_KEY   — API key. For local models (Ollama) any non-empty string works.
//   OPENAI_BASE_URL  — Base URL. Defaults to https://api.openai.com/v1.
//                      Set to http://localhost:11434/v1 for a local Ollama instance.
//   OPENAI_MODEL     — Model name. Defaults to "gpt-4o-mini".
//                      Examples: "llama3.2", "phi4-mini", "mistral"

const isLocal = (process.env.OPENAI_BASE_URL ?? '').includes('localhost') ||
                (process.env.OPENAI_BASE_URL ?? '').includes('127.0.0.1');

const apiKey = process.env.OPENAI_API_KEY ?? (isLocal ? 'local-dev' : undefined);

if (!apiKey) {
  throw new Error(
    'OPENAI_API_KEY environment variable is required when using OpenAI API. ' +
    'For local models (Ollama/LM Studio), set OPENAI_BASE_URL to your local endpoint.'
  );
}

const openai = new OpenAI({
  apiKey,
  baseURL: process.env.OPENAI_BASE_URL ?? undefined,
});

const MODEL = process.env.OPENAI_MODEL ?? 'gpt-4o-mini';

// Batch size for AI curation — read lazily so env vars set after import take effect.
function getBatchSize(): number {
  return parseInt(
    process.env.OPENAI_BATCH_SIZE ?? (isLocal ? '3' : '15'),
    10
  );
}

const BATCH_SIZE = getBatchSize();

const CATEGORIES: ContentCategory[] = [
  'new-tool', 'release', 'tutorial', 'opinion', 'news', 'resource',
];

const SYSTEM_PROMPT = `You are a senior developer who curates a weekly newsletter called "DevPulse" — focused on the best new developer tools, libraries, frameworks, and productivity resources.

For each piece of content, you must:
1. Score it 1-10 on relevance and usefulness to working developers
2. Write a punchy one-line summary (max 100 chars) that makes devs want to click
3. Categorize it
4. Write a tweet-length hook (max 280 chars) for social sharing

Quality bar: Only items scoring 7+ are worth including. Be ruthlessly selective.
Write like a human developer, not a marketing bot. Dry wit > hype.`;

const ITEM_PROMPT_TEMPLATE = (items: RawContent[]) => `Rate and categorize these ${items.length} developer tools/content items. Return a JSON array.

Items:
${items.map((item, i) => `[${i}] ${item.title}\nURL: ${item.url}\nSource: ${item.source}\nScore: ${item.score ?? 'N/A'}\nDescription: ${item.description?.slice(0, 150) ?? 'N/A'}`).join('\n\n')}

Return a JSON array where each element has:
{
  "index": number,
  "aiScore": number (1-10),
  "aiSummary": "string (max 100 chars, punchy one-liner)",
  "category": "${CATEGORIES.join('" | "')}"),
  "tweetHook": "string (max 280 chars, social media hook)"
}

Return ONLY the JSON array, no markdown fences.`;

/**
 * Curate and score content using OpenAI.
 * Processes in configurable batches (env OPENAI_BATCH_SIZE, default 15 for OpenAI / 3 for local models).
 */
export async function curateContent(
  rawItems: RawContent[],
  maxItems = 8
): Promise<CuratedContent[]> {
  const allCurated: CuratedContent[] = [];

  for (let i = 0; i < rawItems.length; i += BATCH_SIZE) {
    const batch = rawItems.slice(i, i + BATCH_SIZE);

    try {
      const response = await openai.chat.completions.create({
        model: MODEL,
        temperature: 0.3,
        response_format: isLocal ? undefined : { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: ITEM_PROMPT_TEMPLATE(batch) },
        ],
      });

      const content = response.choices[0].message.content ?? '{}';
      // Strip markdown fences that local models sometimes add
      const cleaned = content.replace(/^```(?:json)?\s*|\s*```$/gi, '').trim();

      let parsed: any[];
      
      // Handle both array and object wrapping
      const raw = JSON.parse(cleaned);
      parsed = Array.isArray(raw) ? raw : (raw.items ?? raw.ratings ?? raw.results ?? []);

      for (const item of parsed) {
        const rawItem = batch[item.index];
        if (!rawItem) continue;

        allCurated.push({
          raw: rawItem,
          aiScore: Math.min(10, Math.max(1, item.aiScore ?? 5)),
          aiSummary: String(item.aiSummary ?? rawItem.title).slice(0, 100),
          category: CATEGORIES.includes(item.category) ? item.category : 'news',
          tweetHook: String(item.tweetHook ?? item.aiSummary ?? '').slice(0, 280),
          included: false, // set after ranking
        });
      }
    } catch (err) {
      console.error(`[Curator] Batch ${i}-${i + batch.length} failed:`, err);
      // Include batch items with default scores as fallback
      for (const rawItem of batch) {
        allCurated.push({
          raw: rawItem,
          aiScore: 5,
          aiSummary: rawItem.title,
          category: 'news',
          tweetHook: rawItem.title,
          included: false,
        });
      }
    }
  }

  // Sort by AI score, take top N
  allCurated.sort((a, b) => b.aiScore - a.aiScore);
  const top = allCurated.slice(0, maxItems);

  // Mark included items
  for (const item of top) {
    item.included = true;
  }

  console.log(
    `[Curator] Scored ${allCurated.length} items, ${top.length} included (avg score: ${(top.reduce((s, i) => s + i.aiScore, 0) / top.length).toFixed(1)})`
  );

  return top;
}

/**
 * Generate the newsletter subject line and preheader using AI.
 */
export async function generateSubjectLine(
  items: CuratedContent[],
  issueNumber: number
): Promise<{ subject: string; preheader: string }> {
  const response = await openai.chat.completions.create({
    model: MODEL,
    temperature: 0.7,
    messages: [
      {
        role: 'system',
        content: `You write subject lines for "DevPulse" — a developer tools newsletter. Be concise, intriguing, and human. Max 60 chars for subject, max 100 for preheader.`,
      },
      {
        role: 'user',
        content: `Newsletter #${issueNumber} contains these top items:\n${items.map((i) => `- ${i.aiSummary} (${i.category})`).join('\n')}\n\nGenerate a subject and preheader.`,
      },
    ],
    response_format: { type: 'json_object' },
  });

  const result = JSON.parse(response.choices[0].message.content ?? '{}');
  return {
    subject: result.subject ?? `DevPulse #${issueNumber} — This Week in Dev Tools`,
    preheader: result.preheader ?? `${items.length} handpicked tools and articles for ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`,
  };
}
