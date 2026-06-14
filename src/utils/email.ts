import ErrorHandler from "./utility-class.js";

interface SendEmailOptions {
  to: string;
  subject: string;
  plainTextContent: string;
  htmlContent: string;
}

export const sendEmail = async ({
  to,
  subject,
  plainTextContent,
  htmlContent,
}: SendEmailOptions) => {
  const apiKey = process.env.SENDGRID_API_KEY;
  const fromEmail = process.env.SENDGRID_FROM_EMAIL;

  if (!apiKey || !fromEmail) {
    throw new ErrorHandler("SendGrid email config missing", 500);
  }

  const response = await fetch("https://api.sendgrid.com/v3/mail/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      personalizations: [
        {
          to: [{ email: to }],
          subject,
        },
      ],
      from: { email: fromEmail },
      content: [
        {
          type: "text/plain",
          value: plainTextContent,
        },
        {
          type: "text/html",
          value: htmlContent,
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new ErrorHandler(
      `Unable to send email: ${errorText || response.statusText}`,
      500
    );
  }
};
