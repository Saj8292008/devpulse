/**
 * Main newsletter generation pipeline.
 * 
 * This script orchestrates:
 * 1. Content aggregation from all sources
 * 2. AI curation and scoring
 * 3. Newsletter HTML generation
 * 4. Email delivery to subscribers
 * 
 * Run with: npx tsx src/scripts/generate-newsletter.ts
 * Or trigger via Vercel cron job at /api/cron
 */

import { aggregateContent } from '@/lib/sources';
import { curateContent, generateSubjectLine } from '@/lib/ai/curator';
import { generateNewsletterHTML } from '@/lib/template/newsletter';
import { sendNewsletter } from '@/lib/email/sender';
import { getAllConfirmedSubscribers, getSubscriberCount } from '@/lib/db/subscribers';
import { saveIssue, getLatestIssueNumber } from '@/lib/db/issues';
import type { NewsletterIssue, CuratedContent } from '@/types';
import { randomBytes } from 'crypto';

interface PipelineOptions {
  dryRun?: boolean;     // Generate but don't send
  testEmail?: string;   // Send only to this email
  maxItems?: number;    // Max items in newsletter (default: 8)
  light?: boolean;      // Reduced limits for fast local-model testing
  verbose?: boolean;    // Log detailed output
}

export async function runPipeline(options: PipelineOptions = {}): Promise<{
  issue: NewsletterIssue;
  html: string;
  sendResult?: { totalSent: number; failed: number; errors: string[] };
}> {
  const startTime = Date.now();
  const { dryRun = false, testEmail, maxItems = 8, light = false, verbose = true } = options;

  // Light mode: reduce content limits for fast local-model testing
  if (light) {
    process.env.PULSE_LIGHT = 'true';
    if (!process.env.OPENAI_BATCH_SIZE) process.env.OPENAI_BATCH_SIZE = '3';
  }

  console.log('═══════════════════════════════════════════════');
  console.log('⚡ DevPulse Newsletter Pipeline');
  console.log('═══════════════════════════════════════════════');

  // ─── Step 1: Aggregate content ────────────────────────
  console.log('\n📡 Step 1: Aggregating content from sources...');
  const rawContent = await aggregateContent({
    hnLimit: 30,
    githubDays: 7,
    devtoLimit: 20,
    redditLimit: 5,
  });
  console.log(`   → Collected ${rawContent.length} items`);

  if (rawContent.length === 0) {
    throw new Error('No content collected from any source!');
  }

  // ─── Step 2: AI curation ─────────────────────────────
  console.log('\n🤖 Step 2: AI curation and scoring...');
  const curated = await curateContent(rawContent, maxItems);
  console.log(`   → ${curated.length} items selected`);

  if (verbose) {
    console.log('\n   Top picks:');
    for (const item of curated.slice(0, 5)) {
      console.log(`   [${item.aiScore}/10] ${item.aiSummary}`);
    }
  }

  // ─── Step 3: Generate subject line ────────────────────
  console.log('\n✏️  Step 3: Generating subject line...');
  const latestNumber = await getLatestIssueNumber();
  const issueNumber = latestNumber + 1;
  const { subject, preheader } = await generateSubjectLine(curated, issueNumber);
  console.log(`   → "${subject}"`);

  // ─── Step 4: Build the issue ──────────────────────────
  const issue: NewsletterIssue = {
    id: randomBytes(16).toString('hex'),
    number: issueNumber,
    subject,
    preheader,
    items: curated,
    generatedAt: new Date().toISOString(),
  };

  // ─── Step 5: Generate HTML ────────────────────────────
  console.log('\n🎨 Step 5: Generating newsletter HTML...');
  const html = generateNewsletterHTML(issue);
  console.log(`   → Generated ${html.length.toLocaleString()} bytes of HTML`);

  // ─── Step 6: Send ─────────────────────────────────────
  let sendResult;
  
  if (dryRun) {
    console.log('\n📧 Step 6: DRY RUN — skipping email send');
  } else if (testEmail) {
    console.log(`\n📧 Step 6: Sending test email to ${testEmail}...`);
    const { sendTestEmail } = await import('@/lib/email/sender');
    await sendTestEmail(html, testEmail, subject);
    sendResult = { totalSent: 1, failed: 0, errors: [] };
  } else {
    console.log('\n📧 Step 6: Sending to subscribers...');
    const subscribers = await getAllConfirmedSubscribers();
    console.log(`   → ${subscribers.length} confirmed subscribers`);
    
    if (subscribers.length === 0) {
      console.log('   ⚠️  No subscribers yet — skipping send');
      sendResult = { totalSent: 0, failed: 0, errors: [] };
    } else {
      sendResult = await sendNewsletter({
        subject,
        preheader,
        html,
        subscribers,
      });
    }
  }

  // ─── Step 7: Save issue to archive ──────────────────
  console.log('\n💾 Step 7: Saving issue to archive...');
  issue.sentAt = sendResult && sendResult.totalSent > 0 ? new Date().toISOString() : undefined;
  await saveIssue(issue);
  console.log(`   → Issue #${issue.number} saved`);

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\n✅ Pipeline complete in ${elapsed}s`);
  console.log('═══════════════════════════════════════════════');

  return { issue, html, sendResult };
}



// ─── CLI Entry Point ───────────────────────────────────────

if (require.main === module) {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const light = args.includes('--light');
  const testIdx = args.indexOf('--test');
  const testEmail = testIdx !== -1 ? args[testIdx + 1] : undefined;

  runPipeline({ dryRun, light, testEmail })
    .then((result) => {
      console.log('\nIssue:', result.issue.subject);
      console.log('Items:', result.issue.items.length);
      if (result.sendResult) {
        console.log('Sent:', result.sendResult.totalSent);
      }
    })
    .catch((err) => {
      console.error('Pipeline failed:', err);
      process.exit(1);
    });
}
