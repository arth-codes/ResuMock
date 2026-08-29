const nodemailer = require('nodemailer');

exports.sendResetEmail = async (toEmail, resetUrl) => {
  const host = process.env.EMAIL_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.EMAIL_PORT || '587');
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  const from = process.env.EMAIL_FROM || 'noreply@resumock.com';

  if (!user || !pass) {
    // # In development, print the link so the flow can be tested without SMTP credentials.
    // # Never log the token in production — it is a credential.
    if (process.env.NODE_ENV !== 'production') {
      console.warn('Email credentials not configured. Development reset link:', resetUrl);
    } else {
      console.warn('Email credentials not configured; skipping password reset email.');
    }
    return;
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });

  const mailOptions = {
    from,
    to: toEmail,
    subject: 'ResuMock - Password Reset Request',
    html: `
      <h2>Password Reset Request</h2>
      <p>You requested to reset your password. Please click the link below to reset it. This link expires in 30 minutes.</p>
      <p><a href="${resetUrl}" target="_blank" style="padding: 10px 20px; background-color: #bef443; color: black; text-decoration: none; border-radius: 5px; font-weight: bold;">Reset Password</a></p>
      <p>Or copy this link into your browser:</p>
      <p>${resetUrl}</p>
      <p>If you did not request this, you can ignore this email.</p>
    `,
  };

  await transporter.sendMail(mailOptions);
};
