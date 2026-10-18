const nodemailer = require("nodemailer");
const { emailTemp } = require("./emailTemplete");

// Short timeouts so a bad mail server never hangs a request (defaults are 120s+)
const t = {
  connectionTimeout: 15000,
  greetingTimeout: 15000,
  socketTimeout: 20000,
};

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
      },
);

const mailSender = async ({ email, subject, otp, resetLink }) => {
  if (process.env.NODE_ENV !== "production") {
    console.log(
      `[DEV] ${subject} → ${email} | OTP: ${otp || "-"} | Link: ${resetLink || "-"}`,
    );
  }

  await transporter.sendMail({
    from:
      process.env.MAIL_FROM || `"Nexora Social" <${process.env.EMAIL_USER}>`,
    to: email,
    subject,
    html: emailTemp({ otp, resetLink }),
  });

  console.log(`Email sent to ${email}`);
};

module.exports = { mailSender };
