const transporter = require('../config/mailer');

async function sendOtpEmail(email, code, purpose) {
  const fromName = process.env.SMTP_FROM_NAME || 'Berani Bicara';
  const subject = purpose === 'register'
    ? 'Kode verifikasi pendaftaran akun'
    : 'Kode verifikasi masuk akun';

  const text = `Kode OTP kamu adalah ${code}. Kode ini berlaku selama ${Math.round((parseInt(process.env.OTP_TTL_SECONDS || '300', 10)) / 60)} menit. Jangan bagikan kode ini kepada siapa pun.`;

  await transporter.sendMail({
    from: `"${fromName}" <${process.env.SMTP_USER}>`,
    to: email,
    subject,
    text,
    html: `<p>Kode OTP kamu adalah <strong>${code}</strong>.</p><p>Kode ini berlaku selama ${Math.round((parseInt(process.env.OTP_TTL_SECONDS || '300', 10)) / 60)} menit. Jangan bagikan kode ini kepada siapa pun.</p>`,
  });
}

module.exports = { sendOtpEmail };
