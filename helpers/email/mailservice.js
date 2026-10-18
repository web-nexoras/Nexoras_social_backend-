const nodemailer = require("nodemailer");
const { emailTemp } = require("./emailTemplete");

// Short timeouts so a bad mail server never hangs a request (defaults are 120s+)
const t = { connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 20000 };

// Resend HTTP API key (works on hosts like Render that block SMTP ports).
// Accepts RESEND_API_KEY or a Resend key stored in SMTP_PASS (re_...).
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

const mailSender = async ({ email, subject, otp, resetLink }) => {
  const from = process.env.MAIL_FROM || `"Nexora Social" <${process.env.EMAIL_USER}>`;

  if (process.env.NODE_ENV !== "production") {
    console.log(`[DEV] ${subject} → ${email} | OTP: ${otp || "-"} | Link: ${resetLink || "-"}`);
  }

  // 1) Resend HTTP API (preferred on Render — SMTP ports are blocked there)
  if (resendKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: email, subject, html: emailTemp({ otp, resetLink }) }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Resend ${res.status}: ${body}`);
    }
    console.log(`Email sent to ${email} (Resend)`);
    return;
  }

  // 2) SMTP (hosts that allow outbound SMTP) / 3) Gmail fallback (local dev)
  await transporter.sendMail({
    from,
    to: email,
    subject,
    html: emailTemp({ otp, resetLink }),
  });
  console.log(`Email sent to ${email}`);
};

module.exports = { mailSender };
