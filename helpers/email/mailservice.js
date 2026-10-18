const nodemailer = require("nodemailer");
const { emailTemp } = require("./emailTemplete");

// Short timeouts so a bad mail server never hangs a request (defaults are 120s+)
const t = { connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 20000 };

// API keys (Render blocks SMTP ports, so HTTP APIs are preferred there)
const brevoKey = process.env.BREVO_API_KEY || (String(process.env.SMTP_PASS || "").startsWith("xkeysib-") ? process.env.SMTP_PASS : "");
const resendKey = process.env.RESEND_API_KEY || (String(process.env.SMTP_PASS || "").startsWith("re_") ? process.env.SMTP_PASS : "");

const transporter = nodemailer.createTransport(
  process.env.SMTP_HOST
    ? {
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === "true",
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        ...t,
      }
    : {
        service: "gmail",
        auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
        ...t,
      }
);

// Parse "Name <email>" into { name, email } for providers that need them separately
const parseFrom = (from) => {
  const m = String(from).match(/^(.*?)\s*<([^>]+)>$/);
  if (m) return { name: m[1].trim().replace(/^"|"$/g, "") || "Nexora Social", email: m[2].trim() };
  return { name: "Nexora Social", email: from.trim() };
};

const mailSender = async ({ email, subject, otp, resetLink }) => {
  const from = process.env.MAIL_FROM || `"Nexora Social" <${process.env.EMAIL_USER}>`;
  const html = emailTemp({ otp, resetLink });

  if (process.env.NODE_ENV !== "production") {
    console.log(`[DEV] ${subject} → ${email} | OTP: ${otp || "-"} | Link: ${resetLink || "-"}`);
  }

  // 1) Brevo HTTP API (Render-safe; free 300 emails/day)
  if (brevoKey) {
    const sender = parseFrom(from);
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": brevoKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        sender,
        to: [{ email }],
        subject,
        htmlContent: html,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Brevo ${res.status}: ${body}`);
    }
    console.log(`Email sent to ${email} (Brevo)`);
    return;
  }

  // 2) Resend HTTP API (Render-safe)
  if (resendKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: email, subject, html }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Resend ${res.status}: ${body}`);
    }
    console.log(`Email sent to ${email} (Resend)`);
    return;
  }

  // 3) SMTP (hosts that allow outbound SMTP) / 4) Gmail fallback (local dev)
  await transporter.sendMail({ from, to: email, subject, html });
  console.log(`Email sent to ${email}`);
};

module.exports = { mailSender };
