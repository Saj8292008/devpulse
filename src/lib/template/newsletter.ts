import type { CuratedContent, NewsletterIssue } from '@/types';
import { CATEGORY_EMOJI, CATEGORY_LABELS } from '@/lib/constants';

/**
 * Generate a complete HTML email newsletter.
 */
export function generateNewsletterHTML(issue: NewsletterIssue): string {
  const itemsHTML = issue.items
    .map((item) => generateItemHTML(item))
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHTML(issue.subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;padding:32px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
          <!-- Header -->
          <tr>
            <td style="padding:0 24px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,#0c93e7 0%,#015ca0 100%);border-radius:16px;padding:40px 32px;">
                <tr>
                  <td>
                    <div style="font-size:14px;color:rgba(255,255,255,0.7);font-weight:500;letter-spacing:1px;text-transform:uppercase;">Issue #${issue.number}</div>
                    <h1 style="margin:8px 0 0;font-size:28px;color:#ffffff;font-weight:700;line-height:1.2;">⚡ ${escapeHTML(issue.subject)}</h1>
                    <p style="margin:12px 0 0;font-size:15px;color:rgba(255,255,255,0.85);line-height:1.5;">${escapeHTML(issue.preheader)}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Items -->
          <tr>
            <td style="padding:0 24px;">
              ${itemsHTML}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:40px 24px 0;">
              <table width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e2e8f0;padding-top:24px;">
                <tr>
                  <td style="padding:16px 0;">
                    <p style="margin:0;font-size:13px;color:#94a3b8;line-height:1.6;">
                      You're receiving this because you subscribed to <strong>DevPulse</strong>.<br/>
                      Curated with 🤖 by AI · Sent weekly · No spam, ever.
                    </p>
                    <p style="margin:12px 0 0;font-size:12px;color:#94a3b8;">
                      <a href="#" style="color:#0c93e7;text-decoration:none;">Unsubscribe</a> · 
                      <a href="#" style="color:#0c93e7;text-decoration:none;">Preferences</a> · 
                      <a href="#" style="color:#0c93e7;text-decoration:none;">View in Browser</a>
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
        <!-- Open rate tracking pixel (privacy-respecting, no cookies) -->
        <img src="${process.env.NEWSLETTER_URL ?? 'https://devpulse.dev'}/api/track/open/${issue.number}" width="1" height="1" alt="" style="display:none;" />
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function generateItemHTML(item: CuratedContent): string {
  const emoji = CATEGORY_EMOJI[item.category] ?? '📰';
  const label = CATEGORY_LABELS[item.category] ?? 'Article';
  const domain = getDomain(item.raw.url);

  return `
  <div style="margin-bottom:16px;background:#ffffff;border-radius:12px;border:1px solid #e2e8f0;overflow:hidden;">
    <div style="padding:24px;">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
        <span style="display:inline-block;padding:2px 10px;background:#f1f5f9;border-radius:20px;font-size:12px;font-weight:600;color:#475569;">${emoji} ${label}</span>
        <span style="font-size:12px;color:#94a3b8;">${domain}</span>
        ${item.aiScore >= 9 ? '<span style="display:inline-block;padding:2px 10px;background:#fef3c7;border-radius:20px;font-size:11px;font-weight:700;color:#d97706;">🔥 TOP PICK</span>' : ''}
      </div>
      <h2 style="margin:0 0 8px;font-size:18px;font-weight:700;line-height:1.3;">
        <a href="${escapeHTML(item.raw.url)}" style="color:#0f172a;text-decoration:none;">${escapeHTML(item.raw.title)}</a>
      </h2>
      <p style="margin:0 0 12px;font-size:14px;color:#475569;line-height:1.6;">${escapeHTML(item.aiSummary)}</p>
      <div style="display:flex;align-items:center;gap:12px;font-size:12px;color:#94a3b8;">
        ${item.raw.author ? `<span>by ${escapeHTML(item.raw.author)}</span>` : ''}
        ${item.raw.score ? `<span>⬆ ${item.raw.score.toLocaleString()}</span>` : ''}
        <span style="margin-left:auto;font-weight:600;color:#0c93e7;">Score: ${item.aiScore}/10</span>
      </div>
    </div>
  </div>`;
}

function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace('www.', '');
  } catch {
    return url;
  }
}

function escapeHTML(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
