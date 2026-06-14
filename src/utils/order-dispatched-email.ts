export const buildOrderDispatchedEmail = (
  userName: string,
  orderId: string,
  contactEmail: string
) => {
  const plainTextContent = [
    `Hello ${userName},`,
    "",
    "Good news! Your order has been dispatched and is on its way to you.",
    "You should receive it within 3-5 business days.",
    "",
    `Order ID: ${orderId}`,
    "",
    `If you do not receive your order within this time, please contact us at ${contactEmail}.`,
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
    <title>Order Dispatched</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f3f5f7;font-family:Segoe UI, Arial, sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f3f5f7;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;box-shadow:0 12px 30px rgba(17,24,39,0.08);">
            <tr>
              <td style="padding:32px 32px 12px;text-align:center;">
                <h1 style="margin:0;font-size:24px;line-height:1.3;font-weight:700;color:#111827;">
                  Order Dispatched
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
              <td style="padding:0 32px 16px;text-align:left;">
                <p style="margin:0;font-size:15px;line-height:1.6;color:#6f6a61;">
                  Good news! Your order has been dispatched and is on its way to you.
                  You should receive it within <strong style="color:#111827;">3-5 business days</strong>.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 20px;text-align:left;">
                <p style="margin:0;padding:12px 16px;border-radius:10px;background:#fff7f1;color:#f4752c;font-size:14px;font-weight:700;">
                  Order ID: ${orderId}
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 28px;text-align:left;">
                <p style="margin:0;font-size:14px;line-height:1.6;color:#6f6a61;">
                  If you do not receive your order within this time, please contact us at
                  <a href="mailto:${contactEmail}" style="color:#f4752c;text-decoration:none;">${contactEmail}</a>.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 32px 28px;text-align:left;">
                <p style="margin:0;font-size:13px;line-height:1.5;color:#6f6a61;">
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
