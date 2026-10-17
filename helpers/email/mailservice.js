const nodemailer = require("nodemailer");
const { emailTemp } = require("./emailTemplete");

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
    })
  : nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

// Send Mail
const mailSender = async ({ email, subject, otp, resetLink }) => {
  const from = process.env.MAIL_FROM || `"Nexoras Social" <${process.env.EMAIL_USER}>`;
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
