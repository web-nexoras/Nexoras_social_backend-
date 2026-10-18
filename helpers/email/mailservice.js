const nodemailer = require("nodemailer");
const { emailTemp } = require("./emailTemplete");

// Fail fast: default nodemailer timeouts are 120s+ — a bad/slow mail server would hang
// the request for minutes. These keep every mail attempt under ~20 seconds.
const MAIL_TIMEOUTS = {
  connectionTimeout: 15000,
  greetingTimeout: 15000,
  socketTimeout: 20000,
};

// Create Transporter (SMTP-first, Gmail fallback for local dev)
const transporter = process.env.SMTP_HOST
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      ...MAIL_TIMEOUTS,
    })
  : nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
      ...MAIL_TIMEOUTS,
    });

// Send Mail
const mailSender = async ({ email, subject, otp, resetLink }) => {
  const from = process.env.MAIL_FROM || `"Nexoras Social" <${process.env.EMAIL_USER}>`;

  // In development, surface the OTP / reset link directly. This lets the flow keep working
  // for test addresses that can't actually receive mail (e.g. admin@gmail.com → 550 bounce).
  // Logged BEFORE sending so it's always visible, even if delivery later fails/bounces.
  if (process.env.NODE_ENV !== "production") {
    console.log("\n────────────────  DEV MAIL  ────────────────");
    console.log(`[DEV] ${subject}  →  ${email}`);
    if (otp) console.log(`[DEV] OTP       : ${otp}`);
    if (resetLink) console.log(`[DEV] Reset link: ${resetLink}`);
    console.log("────────────────────────────────────────────\n");
  }

  await transporter.sendMail({
    from,
    to: email,
    subject,
    html: emailTemp({ otp, resetLink }),
  });

  console.log(`Email sent successfully to ${email}`);
};

module.exports = {
  mailSender,
};
