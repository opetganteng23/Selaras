const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const Otp = require('../models/Otp');
const { sendOtpEmail } = require('./email.service');

const OTP_TTL_SECONDS = parseInt(process.env.OTP_TTL_SECONDS || '300', 10);
const MAX_ATTEMPTS = 5;

function generateCode() {
  return crypto.randomInt(100000, 1000000).toString();
}

async function issueOtp(email, purpose) {
  const normalizedEmail = email.toLowerCase().trim();
  await Otp.deleteMany({ email: normalizedEmail, purpose, consumed: false });

  const code = generateCode();
  const codeHash = await bcrypt.hash(code, 10);
  const expiresAt = new Date(Date.now() + OTP_TTL_SECONDS * 1000);

  await Otp.create({ email: normalizedEmail, codeHash, purpose, expiresAt });
  await sendOtpEmail(normalizedEmail, code, purpose);
}

async function verifyOtp(email, purpose, code) {
  const normalizedEmail = email.toLowerCase().trim();
  const otp = await Otp.findOne({
    email: normalizedEmail,
    purpose,
    consumed: false,
  }).sort({ createdAt: -1 });

  if (!otp) {
    return { valid: false, reason: 'Kode OTP tidak ditemukan atau sudah kedaluwarsa' };
  }

  if (otp.expiresAt < new Date()) {
    return { valid: false, reason: 'Kode OTP sudah kedaluwarsa' };
  }

  if (otp.attempts >= MAX_ATTEMPTS) {
    return { valid: false, reason: 'Terlalu banyak percobaan, minta kode baru' };
  }

  const match = await bcrypt.compare(code, otp.codeHash);
  if (!match) {
    otp.attempts += 1;
    await otp.save();
    return { valid: false, reason: 'Kode OTP salah' };
  }

  otp.consumed = true;
  await otp.save();
  return { valid: true };
}

module.exports = { issueOtp, verifyOtp };
