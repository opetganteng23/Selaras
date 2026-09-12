const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');
const {
  startRegister,
  completeRegister,
  startLogin,
  completeLogin,
  sanitizeUser,
} = require('../services/auth.service');
const { verifyRefreshToken, signAccessToken, signRefreshToken } = require('../services/token.service');
const { requireAuth } = require('../middleware/auth');
const AdminUser = require('../models/AdminUser');

const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 15,
  message: { error: 'Terlalu banyak percobaan. Coba lagi nanti.' },
});

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/api/auth',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

router.post('/register', authLimiter, [
  body('name').trim().isLength({ min: 2, max: 100 }),
  body('email').isEmail(),
  body('password').isLength({ min: 6, max: 100 }),
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { name, email, password } = req.body;
    await startRegister(name, email, password);
    res.json({ message: 'Kode OTP telah dikirim ke email kamu' });
  } catch (err) {
    next(err);
  }
});

router.post('/register/verify', authLimiter, [
  body('email').isEmail(),
  body('code').isLength({ min: 6, max: 6 }),
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { email, code } = req.body;
    const { accessToken, refreshToken, user } = await completeRegister(email, code);
    res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);
    res.json({ accessToken, user });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authLimiter, [
  body('email').isEmail(),
  body('password').isLength({ min: 1, max: 100 }),
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { email, password } = req.body;
    await startLogin(email, password);
    res.json({ message: 'Kode OTP telah dikirim ke email kamu' });
  } catch (err) {
    next(err);
  }
});

router.post('/login/verify', authLimiter, [
  body('email').isEmail(),
  body('code').isLength({ min: 6, max: 6 }),
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { email, code } = req.body;
    const { accessToken, refreshToken, user } = await completeLogin(email, code);
    res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);
    res.json({ accessToken, user });
  } catch (err) {
    next(err);
  }
});

router.post('/refresh', async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) return res.status(401).json({ error: 'Refresh token tidak ditemukan' });

  try {
    const payload = verifyRefreshToken(token);
    const user = await AdminUser.findById(payload.sub);
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Sesi tidak valid' });
    }
    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);
    res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);
    res.json({ accessToken, user: sanitizeUser(user) });
  } catch (err) {
    res.status(401).json({ error: 'Refresh token tidak valid atau kedaluwarsa' });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie('refreshToken', { path: '/api/auth' });
  res.status(204).end();
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

module.exports = router;
