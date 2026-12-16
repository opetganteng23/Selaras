const bcrypt = require('bcryptjs');
const AdminUser = require('../models/AdminUser');
const { issueOtp, verifyOtp } = require('./otp.service');
const { signAccessToken, signRefreshToken } = require('./token.service');

async function startRegister(name, email, password) {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await AdminUser.findOne({ email: normalizedEmail });
  if (existing && existing.isVerified) {
    const error = new Error('Email sudah terdaftar');
    error.status = 409;
    throw error;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  if (existing) {
    existing.name = name;
    existing.passwordHash = passwordHash;
    await existing.save();
  } else {
    await AdminUser.create({
      name,
      email: normalizedEmail,
      passwordHash,
      role: 'pendamping',
      isVerified: false,
    });
  }

  await issueOtp(normalizedEmail, 'register');
}

async function completeRegister(email, code) {
  const normalizedEmail = email.toLowerCase().trim();
  const result = await verifyOtp(normalizedEmail, 'register', code);
  if (!result.valid) {
    const error = new Error(result.reason);
    error.status = 400;
    throw error;
  }

  const user = await AdminUser.findOne({ email: normalizedEmail });
  if (!user) {
    const error = new Error('Akun tidak ditemukan');
    error.status = 404;
    throw error;
  }

  user.isVerified = true;
  await user.save();

  return {
    accessToken: signAccessToken(user),
    refreshToken: signRefreshToken(user),
    user: sanitizeUser(user),
  };
}

async function startLogin(email, password) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await AdminUser.findOne({ email: normalizedEmail });
  if (!user || !user.isActive) {
    const error = new Error('Email atau kata sandi salah');
    error.status = 401;
    throw error;
  }

  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) {
    const error = new Error('Email atau kata sandi salah');
    error.status = 401;
    throw error;
  }

  if (!user.isVerified) {
    const error = new Error('Akun belum terverifikasi, silakan selesaikan pendaftaran');
    error.status = 403;
    throw error;
  }

  await issueOtp(normalizedEmail, 'login');
}

async function completeLogin(email, code) {
  const normalizedEmail = email.toLowerCase().trim();
  const result = await verifyOtp(normalizedEmail, 'login', code);
  if (!result.valid) {
    const error = new Error(result.reason);
    error.status = 400;
    throw error;
  }

  const user = await AdminUser.findOne({ email: normalizedEmail });
  if (!user) {
    const error = new Error('Akun tidak ditemukan');
    error.status = 404;
    throw error;
  }

  user.lastLogin = new Date();
  await user.save();

  return {
    accessToken: signAccessToken(user),
    refreshToken: signRefreshToken(user),
    user: sanitizeUser(user),
  };
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

module.exports = { startRegister, completeRegister, startLogin, completeLogin, sanitizeUser };
