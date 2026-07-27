/**
 * Confirmation email template.
 * Sent when a user subscribes — they must click the link to confirm.
 */
export function generateConfirmationHTML(params: {
  name?: string;
  confirmationUrl: string;
  unsubscribeUrl: string;
}): string {
  const { name, confirmationUrl, unsubscribeUrl } = params;
  const greeting = name ? `Hey ${escapeHTML(name)},` : 'Hey there,';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Confirm your subscription — DevPulse</title>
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
                    <div style="font-size:40px;margin-bottom:12px;">⚡</div>
                    <h1 style="margin:0;font-size:24px;color:#ffffff;font-weight:700;line-height:1.3;">
                      You're almost in!
                    </h1>
                    <p style="margin:8px 0 0;font-size:15px;color:rgba(255,255,255,0.85);line-height:1.5;">
                      One last step to join DevPulse.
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
                      Thanks for subscribing to <strong style="color:#0f172a;">DevPulse</strong> — the AI-powered developer tools newsletter.
                    </p>
                    <p style="margin:0 0 24px;font-size:15px;color:#475569;line-height:1.6;">
                      Click the button below to confirm your email address. You'll start receiving our weekly issues every Tuesday morning.
                    </p>

                    <!-- CTA Button -->
                    <table cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
                      <tr>
                        <td style="background:#0c93e7;border-radius:12px;padding:14px 32px;text-align:center;">
                          <a href="${escapeHTML(confirmationUrl)}" style="color:#ffffff;font-size:16px;font-weight:700;text-decoration:none;display:inline-block;">
                            ✅ Confirm Subscription
                          </a>
                        </td>
                      </tr>
                    </table>

                    <p style="margin:0 0 8px;font-size:13px;color:#94a3b8;line-height:1.5;">
                      Button not working? Copy and paste this link into your browser:
                    </p>
                    <p style="margin:0 0 24px;font-size:12px;color:#0c93e7;word-break:break-all;line-height:1.5;">
                      <a href="${escapeHTML(confirmationUrl)}" style="color:#0c93e7;text-decoration:underline;">${escapeHTML(confirmationUrl)}</a>
                    </p>

                    <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0;" />

                    <p style="margin:0 0 8px;font-size:12px;color:#94a3b8;line-height:1.5;">
                      Didn't sign up for DevPulse? You can safely ignore this email, or
                      <a href="${escapeHTML(unsubscribeUrl)}" style="color:#94a3b8;">unsubscribe instantly</a>.
                    </p>
                    <p style="margin:0;font-size:12px;color:#94a3b8;line-height:1.5;">
                      No spam, ever. Just the best dev tools, curated by AI.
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
