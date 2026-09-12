const express = require('express');
const router = express.Router();
const { body, query, param, validationResult } = require('express-validator');
const Case = require('../models/Case');

function requireAdmin(req, res, next) {
  const key = req.headers['x-admin-key'];
  if (!key || key !== process.env.ADMIN_SECRET_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

router.get('/cases', requireAdmin, [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { status, riskLevel, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (riskLevel) filter.riskLevel = riskLevel;

  const [cases, total] = await Promise.all([
    Case.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit, 10)),
    Case.countDocuments(filter),
  ]);

  res.json({ cases, total, page: parseInt(page, 10), limit: parseInt(limit, 10) });
});

router.patch('/cases/:id/status', requireAdmin, [
  param('id').isMongoId(),
  body('status').isIn(['open', 'in_progress', 'closed']),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const updated = await Case.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status },
    { new: true }
  );
  if (!updated) return res.status(404).json({ error: 'Kasus tidak ditemukan' });
  res.json(updated);
});

module.exports = router;
