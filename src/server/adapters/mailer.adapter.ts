import "server-only";

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/**
 * Sends transactional email via Resend REST API.
 * - In development, if RESEND_API_KEY / EMAIL_FROM are not set, logs the message to console.
 * - In production, fails loudly if RESEND_API_KEY or EMAIL_FROM is missing.
 */
export async function sendEmail(input: SendEmailInput): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();

  if (!apiKey || !from) {
    if (process.env.NODE_ENV !== "production") {
      console.info(
        `[mailer:dev] To: ${input.to} | Subject: ${input.subject}\n${input.text}`,
      );
      return;
    }
    throw new Error(
      "RESEND_API_KEY and EMAIL_FROM must be configured in production",
    );
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      subject: input.subject,
      html: input.html,
      text: input.text,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Resend API error (${res.status}): ${body}`);
  }
}

export async function sendPasswordResetEmail(params: {
  to: string;
  resetUrl: string;
}): Promise<void> {
  const subject = "Reset your STYLQO password";
  const text = [
    "We received a request to reset your STYLQO password.",
    "",
    `Reset link (valid for 30 minutes): ${params.resetUrl}`,
    "",
    "If you did not request this, you can safely ignore this email.",
  ].join("\n");

  const html = `
    <div style="font-family: sans-serif; color: #2e160a; line-height: 1.5; max-width: 480px;">
      <h2 style="letter-spacing: 0.15em;">STYLQO</h2>
      <p>We received a request to reset your password.</p>
      <p>
        <a href="${params.resetUrl}" style="display:inline-block;padding:10px 20px;background:#2e160a;color:#ffffff;text-decoration:none;border-radius:6px;">
          Reset Password
        </a>
      </p>
      <p style="font-size:12px;color:#6e6a66;">This link expires in 30 minutes and can only be used once.</p>
      <p style="font-size:12px;color:#6e6a66;">If you did not request this, you can safely ignore this email.</p>
    </div>
  `.trim();

  await sendEmail({ to: params.to, subject, text, html });
}
