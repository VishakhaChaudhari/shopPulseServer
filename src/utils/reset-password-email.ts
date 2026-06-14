export const buildResetPasswordEmail = (
  resetLink: string,
  userName: string
) => {
  const plainTextContent = [
    `Hello ${userName},`,
    "",
    "We received a request to reset the password for your ShopPulse account.",
    "",
    "Reset your password using this link:",
    resetLink,
    "",
    "This link will expire in 24 hours for security reasons.",
    "",
    "If you did not request a password reset, you can safely ignore this email.",
    "",
    "Regards,",
    "ShopPulse Team",
  ].join("\n");

  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Reset your password</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f3f5f7;font-family:Segoe UI, Arial, sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f3f5f7;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;box-shadow:0 12px 30px rgba(17,24,39,0.08);">
            <tr>
              <td style="padding:32px 32px 12px;text-align:center;">
                <h1 style="margin:0;font-size:24px;line-height:1.3;font-weight:700;color:#111827;">
                  Reset Your Password
                </h1>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 8px;text-align:left;">
                <p style="margin:0;font-size:15px;line-height:1.6;color:#111827;font-weight:600;">
                  Hello ${userName},
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 20px;text-align:left;">
                <p style="margin:0;font-size:15px;line-height:1.6;color:#6f6a61;">
                  We received a request to reset the password for your ShopPulse account.
                  Click the button below to choose a new password.
                </p>
              </td>
            </tr>
            <tr>
              <td align="left" style="padding:0 32px 24px;">
                <table role="presentation" cellspacing="0" cellpadding="0">
                  <tr>
                    <td align="left" style="border-radius:999px;background-color:#f4752c;">
                      <a
                        href="${resetLink}"
                        target="_blank"
                        style="display:inline-block;padding:10px 20px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px;background-color:#f4752c;"
                      >
                        Reset Password
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 20px;text-align:left;">
                <p style="margin:0;font-size:13px;line-height:1.6;color:#6f6a61;">
                  This link will expire in <strong style="color:#111827;">24 hours</strong> for security reasons.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 28px;text-align:left;">
                <p style="margin:0;font-size:13px;line-height:1.6;color:#9ca3af;">
                  If you did not request a password reset, you can safely ignore this email.
                  Someone may have entered your email address by mistake.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 32px 28px;text-align:left;">
                <p style="margin:0 0 6px;font-size:13px;line-height:1.5;color:#6f6a61;">
                  Regards,<br />
                  <strong style="color:#111827;">ShopPulse Team</strong>
                </p>
                
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
  `.trim();

  return { plainTextContent, htmlContent };
};
