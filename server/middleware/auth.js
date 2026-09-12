const { verifyAccessToken } = require('../services/token.service');
const AdminUser = require('../models/AdminUser');

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Token tidak ditemukan' });
  }

  try {
    const payload = verifyAccessToken(token);
    const user = await AdminUser.findById(payload.sub);
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'Sesi tidak valid' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token tidak valid atau kedaluwarsa' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Akses ditolak' });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
