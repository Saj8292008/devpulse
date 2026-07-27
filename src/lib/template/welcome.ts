/**
 * Welcome email template.
 * Sent immediately after a subscriber confirms their email.
 */
export function generateWelcomeHTML(params: {
  name?: string;
  archiveUrl: string;
  unsubscribeUrl: string;
}): string {
  const { name, archiveUrl, unsubscribeUrl } = params;
  const greeting = name ? `Hey ${escapeHTML(name)},` : 'Hey there,';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to DevPulse!</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;padding:32px 0;">
    <tr>
      <td align="center">
        <table width="480" cellpadding="0" cellspacing="0" style="max-width:480px;width:100%;">

          <!-- Header -->
          <tr>
            <td style="padding:0 24px 24px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,#0c93e7 0%,#015ca0 100%);border-radius:16px;padding:40px 32px;text-align:center;">
                <tr>
                  <td>
                    <div style="font-size:40px;margin-bottom:12px;">🎉</div>
                    <h1 style="margin:0;font-size:24px;color:#ffffff;font-weight:700;line-height:1.3;">
                      Welcome to DevPulse!
                    </h1>
                    <p style="margin:8px 0 0;font-size:15px;color:rgba(255,255,255,0.85);line-height:1.5;">
                      You're confirmed. Great content starts Tuesday.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:0 24px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;border:1px solid #e2e8f0;padding:32px;">
                <tr>
                  <td>
                    <p style="margin:0 0 16px;font-size:16px;color:#0f172a;line-height:1.6;">
                      ${greeting}
                    </p>
                    <p style="margin:0 0 16px;font-size:15px;color:#475569;line-height:1.6;">
                      You're all set! You'll receive your first issue of <strong style="color:#0f172a;">DevPulse</strong> on Tuesday morning.
                    </p>
                    <p style="margin:0 0 20px;font-size:15px;color:#475569;line-height:1.6;">
                      In the meantime, here's what you can look forward to:
                    </p>

                    <!-- Feature list -->
                    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
                      <tr>
                        <td style="padding:12px 16px;background:#f8fafc;border-radius:8px;border-left:3px solid #0c93e7;">
                          <p style="margin:0;font-size:14px;color:#0f172a;font-weight:600;">🤖 AI-Curated Picks</p>
                          <p style="margin:4px 0 0;font-size:13px;color:#64748b;">Every item scored 1-10 by GPT-4o. Only the best make the cut.</p>
                        </td>
                      </tr>
                    </table>

                    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
                      <tr>
                        <td style="padding:12px 16px;background:#f8fafc;border-radius:8px;border-left:3px solid #0c93e7;">
                          <p style="margin:0;font-size:14px;color:#0f172a;font-weight:600;">📡 5+ Sources</p>
                          <p style="margin:4px 0 0;font-size:13px;color:#64748b;">Hacker News, GitHub Trending, dev.to, Reddit, Product Hunt — all in one digest.</p>
                        </td>
                      </tr>
                    </table>

                    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
                      <tr>
                        <td style="padding:12px 16px;background:#f8fafc;border-radius:8px;border-left:3px solid #0c93e7;">
                          <p style="margin:0;font-size:14px;color:#0f172a;font-weight:600;">🔒 No Tracking, No Spam</p>
                          <p style="margin:4px 0 0;font-size:13px;color:#64748b;">Privacy-respecting open tracking (aggregate only). Unsubscribe anytime, one click.</p>
                        </td>
                      </tr>
                    </table>

                    <!-- CTA Buttons -->
                    <table cellpadding="0" cellspacing="0" style="margin-bottom:16px;">
                      <tr>
                        <td style="background:#0c93e7;border-radius:12px;padding:14px 32px;text-align:center;">
                          <a href="${escapeHTML(archiveUrl)}" style="color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;display:inline-block;">
                            📚 Browse the Archive
                          </a>
                        </td>
                      </tr>
                    </table>

                    <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0;" />

                    <p style="margin:0 0 8px;font-size:12px;color:#94a3b8;line-height:1.5;">
                      Until Tuesday — happy shipping! 🚀
                    </p>
                    <p style="margin:0;font-size:12px;color:#94a3b8;line-height:1.5;">
                      If you ever want to stop receiving these emails,
                      <a href="${escapeHTML(unsubscribeUrl)}" style="color:#94a3b8;">click here to unsubscribe</a>.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:24px 24px 0;text-align:center;">
              <p style="margin:0;font-size:12px;color:#94a3b8;line-height:1.5;">
                ⚡ <strong style="color:#64748b;">DevPulse</strong> — AI-Powered Developer Tools Newsletter
              </p>
              <p style="margin:4px 0 0;font-size:11px;color:#cbd5e1;">
                Curated with 🤖 · Delivered weekly · Free forever
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function escapeHTML(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
