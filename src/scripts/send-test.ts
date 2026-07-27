#!/usr/bin/env tsx
/**
 * Send a test newsletter email to a specific address.
 *
 * Usage:
 *   npm run send-test -- --email you@email.com
 *   npm run send-test -- --email you@email.com --light  # Reduced content for fast local testing
 *
 * This generates a full newsletter and sends it as a test,
 * without saving to the archive or affecting subscribers.
 */

import { runPipeline } from '@/scripts/generate-newsletter';

async function main() {
  const args = process.argv.slice(2);
  const emailIdx = args.indexOf('--email');
  const testEmail = emailIdx !== -1 ? args[emailIdx + 1] : undefined;
  const light = args.includes('--light');

  if (!testEmail) {
    console.error('Usage: npm run send-test -- --email you@email.com [--light]');
    process.exit(1);
  }

  console.log(`📧 Sending test newsletter to ${testEmail}${light ? ' (light mode)' : ''}`);
  console.log('');

  const result = await runPipeline({
    dryRun: false,
    testEmail,
    light,
    verbose: true,
  });

  console.log('');  
  console.log('✅ Test email sent!');
  console.log(`   Subject: ${result.issue.subject}`);
  console.log(`   Items: ${result.issue.items.length}`);
  console.log(`   To: ${testEmail}`);
}

main().catch((err) => {
  console.error('Failed:', err);
  process.exit(1);
});
