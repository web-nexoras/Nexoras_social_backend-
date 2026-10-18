const nodemailer = require("nodemailer");
const { emailTemp } = require("./emailTemplete");

const t = { connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 20000 };
const useSmtp = Boolean(process.env.SMTP_HOST);

const transporter = nodemailer.createTransport(
  useSmtp
    ? {
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === "true",
        auth: {
          user: (process.env.SMTP_USER || "").trim(),
          pass: (process.env.SMTP_PASS || "").trim(),
        },
        ...t,
      }
    : {
        service: "gmail",
        auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
        ...t,
      }
);

transporter.verify((err) => {
  if (err) console.error("[MAIL] SMTP verify failed:", err.message);
  else console.log(`[MAIL] Ready via ${useSmtp ? "SMTP (" + process.env.SMTP_HOST + ")" : "Gmail"}`);
});

const mailSender = async ({ email, subject, otp, resetLink }) => {
  if (process.env.NODE_ENV !== "production") {
    console.log(`[DEV] ${subject} → ${email} | OTP: ${otp || "-"} | Link: ${resetLink || "-"}`);
  }

  const from = useSmtp
    ? process.env.MAIL_FROM || `"Nexora Social" <${process.env.SMTP_USER}>`
    : `"Nexora Social" <${process.env.EMAIL_USER}>`;

  try {
    const info = await transporter.sendMail({
      from,
      to: email,
      subject,
      text: otp
        ? `Your Nexora Social OTP: ${otp}\nThis code is valid for 10 minutes. Do not share it with anyone.`
        : `Password reset link: ${resetLink}`,
      html: emailTemp({ otp, resetLink }),
    });

    console.log(`Email sent to ${email} | id: ${info.messageId}`);
    return info;
  } catch (err) {
    console.error(`[MAIL] Failed to send to ${email}:`, err.code, err.message);
    throw err;
  }
};

module.exports = { mailSender };