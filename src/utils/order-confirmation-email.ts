import type { OrderDocument } from "../models/order.js";

const formatCurrency = (amount: number) =>
  `₹${amount.toLocaleString("en-IN")}`;

type OrderConfirmationData = Pick<
  OrderDocument,
  "orderItems" | "total" | "shippingInfo" | "subtotal" | "tax" | "shippingCharges" | "discount"
> & {
  _id: { toString(): string };
};

export const buildOrderConfirmationEmail = (
  userName: string,
  order: OrderConfirmationData
) => {
  const orderId = String(order._id);
  const itemsRows = order.orderItems
    .map(
      (item) => `
        <tr>
          <td style="padding:10px 0;color:#111827;font-size:14px;">
            ${item.name}
          </td>
          <td style="padding:10px 0;color:#6f6a61;font-size:14px;text-align:center;">
            ${item.quantity}
          </td>
          <td style="padding:10px 0;color:#111827;font-size:14px;text-align:right;">
            ${formatCurrency(item.price * item.quantity)}
          </td>
        </tr>
      `
    )
    .join("");

  const plainTextContent = [
    `Hello ${userName},`,
    "",
    "We have successfully received your order and payment.",
    "Your order is now being processed.",
    "Once your product is dispatched, we will notify you by email.",
    "",
    `Order ID: ${orderId}`,
    "",
    "Order items:",
    ...order.orderItems.map(
      (item) =>
        `- ${item.name} x ${item.quantity} = ${formatCurrency(item.price * item.quantity)}`
    ),
    "",
    `Subtotal: ${formatCurrency(order.subtotal)}`,
    `Tax: ${formatCurrency(order.tax)}`,
    `Shipping: ${formatCurrency(order.shippingCharges)}`,
    `Discount: ${formatCurrency(order.discount)}`,
    `Total: ${formatCurrency(order.total)}`,
    "",
    "Shipping address:",
    `${order.shippingInfo.address}`,
    `${order.shippingInfo.city}, ${order.shippingInfo.state}`,
    `${order.shippingInfo.country} - ${order.shippingInfo.pinCode}`,
    "",
    "Thank you for shopping with ShopPulse.",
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
    <title>Order Confirmation</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f3f5f7;font-family:Segoe UI, Arial, sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f3f5f7;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;box-shadow:0 12px 30px rgba(17,24,39,0.08);">
            <tr>
              <td style="padding:32px 32px 12px;text-align:center;">
                <h1 style="margin:0;font-size:24px;line-height:1.3;font-weight:700;color:#111827;">
                  Order Received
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
                  We have successfully received your order and payment.
                  Your order is now being processed.
                  Once your product is dispatched, we will notify you by email.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 16px;text-align:left;">
                <p style="margin:0;padding:12px 16px;border-radius:10px;background:#fff7f1;color:#f4752c;font-size:14px;font-weight:700;">
                  Order ID: ${orderId}
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 20px;text-align:left;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <thead>
                    <tr>
                      <th style="padding:0 0 8px;text-align:left;color:#6f6a61;font-size:12px;font-weight:700;text-transform:uppercase;">Product</th>
                      <th style="padding:0 0 8px;text-align:center;color:#6f6a61;font-size:12px;font-weight:700;text-transform:uppercase;">Qty</th>
                      <th style="padding:0 0 8px;text-align:right;color:#6f6a61;font-size:12px;font-weight:700;text-transform:uppercase;">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${itemsRows}
                  </tbody>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 20px;text-align:left;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border-radius:12px;padding:16px;">
                  <tr>
                    <td style="padding:4px 16px;color:#6f6a61;font-size:14px;">Subtotal</td>
                    <td style="padding:4px 16px;color:#111827;font-size:14px;text-align:right;">${formatCurrency(order.subtotal)}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 16px;color:#6f6a61;font-size:14px;">Tax</td>
                    <td style="padding:4px 16px;color:#111827;font-size:14px;text-align:right;">${formatCurrency(order.tax)}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 16px;color:#6f6a61;font-size:14px;">Shipping</td>
                    <td style="padding:4px 16px;color:#111827;font-size:14px;text-align:right;">${formatCurrency(order.shippingCharges)}</td>
                  </tr>
                  <tr>
                    <td style="padding:4px 16px;color:#6f6a61;font-size:14px;">Discount</td>
                    <td style="padding:4px 16px;color:#111827;font-size:14px;text-align:right;">-${formatCurrency(order.discount)}</td>
                  </tr>
                  <tr>
                    <td style="padding:8px 16px 4px;color:#111827;font-size:15px;font-weight:700;">Total Paid</td>
                    <td style="padding:8px 16px 4px;color:#f4752c;font-size:15px;font-weight:700;text-align:right;">${formatCurrency(order.total)}</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 24px;text-align:left;">
                <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#111827;">Shipping Address</p>
                <p style="margin:0;font-size:14px;line-height:1.6;color:#6f6a61;">
                  ${order.shippingInfo.address}<br />
                  ${order.shippingInfo.city}, ${order.shippingInfo.state}<br />
                  ${order.shippingInfo.country} - ${order.shippingInfo.pinCode}
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 32px 28px;text-align:left;">
                <p style="margin:0 0 6px;font-size:13px;line-height:1.5;color:#6f6a61;">
                  Thank you for shopping with ShopPulse.<br />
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
