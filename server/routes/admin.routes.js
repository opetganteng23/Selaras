const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const multer = require('multer');
const { body, query, param, validationResult } = require('express-validator');
const Case = require('../models/Case');
const AdminUser = require('../models/AdminUser');
const AiConfig = require('../models/AiConfig');
const { encrypt } = require('../utils/secretBox');
const { clientFor, getClients } = require('../config/anthropic');
const KnowledgeEntry = require('../models/KnowledgeEntry');
const SiteConfig = require('../models/SiteConfig');
const { requireAuth, requireRole } = require('../middleware/auth');
const { sanitizeUser } = require('../services/auth.service');
const { extractPdfText } = require('../services/pdf.service');
const { chunkText } = require('../utils/chunkText');
const { computeStats } = require('../services/stats.service');
const { buildStatsXlsx, buildStatsPptx } = require('../services/statsExport.service');
const { invalidateKnowledgeCache } = require('../services/knowledge.service');

const KNOWLEDGE_CATEGORIES = ['kbgo_type', 'action_guide', 'platform_report', 'legal_info', 'emotional_support', 'evidence_guide', 'referral'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== 'application/json' && file.mimetype !== 'application/pdf') {
      return cb(new Error('File harus berformat JSON atau PDF'));
    }
    cb(null, true);
  },
});
const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('File harus berupa gambar'));
    }
    cb(null, true);
  },
});

router.use(requireAuth, requireRole('admin'));

// Cases

router.get('/cases', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { status, riskLevel, view, page = 1, limit = 20 } = req.query;
  const filter = {};
  // view=contact: the user asked to be contacted. view=auto: anonymous cases written by the system.
  if (view === 'contact') filter.$or = [{ source: { $ne: 'auto' } }, { contactRequested: true }];
  if (view === 'auto') filter.$and = [{ source: 'auto' }, { contactRequested: { $ne: true } }];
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

router.patch('/cases/:id/status', [
  param('id').isMongoId(),
  body('status').isIn(['open', 'in_progress', 'closed']),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const now = new Date();
  const update = { status: req.body.status, statusChangedAt: now };
  // closedAt drives the resolution-time statistics; reopening clears it.
  update.closedAt = req.body.status === 'closed' ? now : null;
  const updated = await Case.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!updated) return res.status(404).json({ error: 'Kasus tidak ditemukan' });
  res.json(updated);
});

// Statistics (aggregate only)

const statsValidators = [
  query('from').optional().isISO8601({ strict: true }).isLength({ min: 10, max: 10 }),
  query('to').optional().isISO8601({ strict: true }).isLength({ min: 10, max: 10 }),
];

function statsQuery(req) {
  let { from, to } = req.query;
  if (from && to && from > to) [from, to] = [to, from];
  return { from, to };
}

router.get('/stats', statsValidators, async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  try {
    res.json(await computeStats(statsQuery(req)));
  } catch (err) {
    next(err);
  }
});

router.get('/stats/export.xlsx', statsValidators, async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  try {
    const stats = await computeStats(statsQuery(req));
    const buffer = await buildStatsXlsx(stats);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="statistik-selaras-${stats.range.from}-sd-${stats.range.to}.xlsx"`);
    res.send(Buffer.from(buffer));
  } catch (err) {
    next(err);
  }
});

router.get('/stats/export.pptx', statsValidators, async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  try {
    const stats = await computeStats(statsQuery(req));
    const buffer = await buildStatsPptx(stats);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
    res.setHeader('Content-Disposition', `attachment; filename="executive-summary-selaras-${stats.range.from}-sd-${stats.range.to}.pptx"`);
    res.send(Buffer.from(buffer));
  } catch (err) {
    next(err);
  }
});

// User management (CRUD)

router.get('/users', async (req, res) => {
  const users = await AdminUser.find().sort({ createdAt: -1 });
  res.json({ users: users.map(sanitizeUser) });
});

router.post('/users', [
  body('name').trim().isLength({ min: 2, max: 100 }),
  body('email').isEmail(),
  body('password').isLength({ min: 6, max: 100 }),
  body('role').isIn(['admin', 'pendamping']),
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { name, email, password, role } = req.body;
    const existing = await AdminUser.findOne({ email: email.toLowerCase().trim() });
    if (existing) return res.status(409).json({ error: 'Email sudah terdaftar' });

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await AdminUser.create({
      name,
      email: email.toLowerCase().trim(),
      passwordHash,
      role,
      isVerified: true,
    });

    res.status(201).json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id', [
  param('id').isMongoId(),
  body('name').optional().trim().isLength({ min: 2, max: 100 }),
  body('role').optional().isIn(['admin', 'pendamping']),
  body('isActive').optional().isBoolean(),
  body('password').optional().isLength({ min: 6, max: 100 }),
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const update = {};
    if (req.body.name !== undefined) update.name = req.body.name;
    if (req.body.role !== undefined) update.role = req.body.role;
    if (req.body.isActive !== undefined) update.isActive = req.body.isActive;
    if (req.body.password) update.passwordHash = await bcrypt.hash(req.body.password, 12);

    const user = await AdminUser.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!user) return res.status(404).json({ error: 'Pengguna tidak ditemukan' });
    res.json({ user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.delete('/users/:id', [
  param('id').isMongoId(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  if (req.params.id === req.user._id.toString()) {
    return res.status(400).json({ error: 'Tidak dapat menghapus akun sendiri' });
  }

  const deleted = await AdminUser.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Pengguna tidak ditemukan' });
  res.status(204).end();
});

// AI configuration

router.get('/ai-config', async (req, res) => {
  const config = await AiConfig.getConfig();
  res.json({ config });
});

router.put('/ai-config', [
  body('model').optional().trim().isLength({ min: 1, max: 100 }),
  body('effort').optional().isIn(AiConfig.EFFORT_LEVELS),
  body('maxTokens').optional().isInt({ min: 1024, max: 16000 }),
  body('extraInstructions').optional().trim().isLength({ max: 4000 }),
  body('apiKey').optional().trim().matches(/^sk-ant-[A-Za-z0-9_-]{20,300}$/).withMessage('Format API key tidak valid'),
  body('clearApiKey').optional().isBoolean(),
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const config = await AiConfig.getConfig();
    if (req.body.model !== undefined) config.model = req.body.model;
    if (req.body.effort !== undefined) config.effort = req.body.effort;
    if (req.body.maxTokens !== undefined) config.maxTokens = req.body.maxTokens;
    if (req.body.extraInstructions !== undefined) config.extraInstructions = req.body.extraInstructions;
    if (req.body.clearApiKey) {
      config.apiKeyEnc = '';
      config.apiKeyHint = '';
      config.apiKeyUpdatedAt = new Date();
    } else if (req.body.apiKey) {
      config.apiKeyEnc = encrypt(req.body.apiKey);
      config.apiKeyHint = req.body.apiKey.slice(-4);
      config.apiKeyUpdatedAt = new Date();
    }
    config.updatedAt = new Date();
    config.updatedBy = req.user._id;
    await config.save();

    res.json({ config });
  } catch (err) {
    next(err);
  }
});

// Checks a key with a tiny request. Tests the key in the body, or the stored/env keys if none is given.
router.post('/ai-config/test-key', [
  body('apiKey').optional({ checkFalsy: true }).trim().matches(/^sk-ant-[A-Za-z0-9_-]{20,300}$/),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ error: 'Format API key tidak valid' });
  try {
    const config = await AiConfig.getConfig();
    const targets = req.body.apiKey
      ? [{ source: 'input', client: clientFor(req.body.apiKey) }]
      : getClients(config);
    if (!targets.length) return res.json({ results: [{ source: 'none', ok: false, message: 'Belum ada API key' }] });
    const results = [];
    for (const t of targets) {
      try {
        await t.client.messages.create({ model: 'claude-haiku-5-5', max_tokens: 8, messages: [{ role: 'user', content: 'ping' }] });
        results.push({ source: t.source, ok: true, message: 'Key valid' });
      } catch (err) {
        results.push({ source: t.source, ok: false, message: err.apiMessage || err.message });
      }
    }
    res.json({ results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Knowledge base (RAG) management

// Any change to the knowledge base refreshes the cached search index used by chat.
router.use('/knowledge', (req, res, next) => {
  if (req.method !== 'GET') res.on('finish', () => { if (res.statusCode < 400) invalidateKnowledgeCache(); });
  next();
});

router.get('/knowledge', async (req, res) => {
  const { category } = req.query;
  const filter = {};
  if (category) filter.category = category;
  const entries = await KnowledgeEntry.find(filter).sort({ updatedAt: -1 });
  res.json({ entries });
});

router.post('/knowledge', [
  body('category').isIn(KNOWLEDGE_CATEGORIES),
  body('title').trim().isLength({ min: 1, max: 200 }),
  body('content').trim().isLength({ min: 1, max: 5000 }),
  body('tags').optional().isArray(),
  body('riskLevels').optional().isArray(),
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { category, title, content, tags = [], riskLevels = [] } = req.body;
    const entry = await KnowledgeEntry.create({
      category, title, content, tags, riskLevels, isActive: true, updatedAt: new Date(),
    });
    res.status(201).json({ entry });
  } catch (err) {
    next(err);
  }
});

router.patch('/knowledge/:id', [
  param('id').isMongoId(),
  body('title').optional().trim().isLength({ min: 1, max: 200 }),
  body('content').optional().trim().isLength({ min: 1, max: 5000 }),
  body('tags').optional().isArray(),
  body('riskLevels').optional().isArray(),
  body('isActive').optional().isBoolean(),
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const update = { ...req.body, updatedAt: new Date() };
    const entry = await KnowledgeEntry.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!entry) return res.status(404).json({ error: 'Entri tidak ditemukan' });
    res.json({ entry });
  } catch (err) {
    next(err);
  }
});

router.delete('/knowledge/:id', [
  param('id').isMongoId(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const deleted = await KnowledgeEntry.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ error: 'Entri tidak ditemukan' });
  res.status(204).end();
});

router.post('/knowledge/upload', upload.single('file'), [
  body('category').optional().isIn(KNOWLEDGE_CATEGORIES),
  body('title').optional().trim().isLength({ max: 200 }),
  body('tags').optional().trim().isLength({ max: 500 }),
  body('riskLevels').optional().trim().isLength({ max: 200 }),
], async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'File tidak ditemukan' });

  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const isPdf = req.file.mimetype === 'application/pdf';

  try {
    let sanitized;

    if (isPdf) {
      const { category, title } = req.body;
      if (!category) {
        return res.status(400).json({ error: 'Pilih kategori untuk basis pengetahuan dari file PDF' });
      }

      const tags = req.body.tags ? req.body.tags.split(',').map((t) => t.trim()).filter(Boolean) : [];
      const riskLevels = req.body.riskLevels ? req.body.riskLevels.split(',').map((t) => t.trim()).filter(Boolean) : [];
      const baseTitle = title || req.file.originalname.replace(/\.pdf$/i, '');

      const text = await extractPdfText(req.file.buffer);
      const chunks = chunkText(text);

      if (chunks.length === 0) {
        return res.status(400).json({ error: 'Tidak ada teks yang bisa diekstrak dari PDF ini' });
      }

      sanitized = chunks.map((chunk, i) => ({
        category,
        title: chunks.length > 1 ? `${baseTitle} (bagian ${i + 1})`.slice(0, 200) : baseTitle.slice(0, 200),
        content: chunk.slice(0, 5000),
        tags,
        riskLevels,
        isActive: true,
        updatedAt: new Date(),
      }));
    } else {
      const parsed = JSON.parse(req.file.buffer.toString('utf-8'));
      const entries = Array.isArray(parsed) ? parsed : [parsed];

      sanitized = [];
      for (const item of entries) {
        if (!item.title || !item.content || !KNOWLEDGE_CATEGORIES.includes(item.category)) {
          return res.status(400).json({ error: 'Format entri tidak valid, pastikan category, title, dan content terisi benar' });
        }
        sanitized.push({
          category: item.category,
          title: String(item.title).slice(0, 200),
          content: String(item.content).slice(0, 5000),
          tags: Array.isArray(item.tags) ? item.tags : [],
          riskLevels: Array.isArray(item.riskLevels) ? item.riskLevels : [],
          isActive: true,
          updatedAt: new Date(),
        });
      }
    }

    const inserted = await KnowledgeEntry.insertMany(sanitized);
    res.status(201).json({ inserted: inserted.length });
  } catch (err) {
    res.status(400).json({ error: isPdf ? 'Gagal memproses PDF, pastikan file tidak rusak atau terkunci' : 'Gagal memproses file, pastikan format JSON valid' });
  }
});

// Site content (hero image)

router.get('/site', async (req, res) => {
  const config = await SiteConfig.getConfig();
  res.json({ heroImage: config.heroImage || '' });
});

router.post('/site/hero-image', uploadImage.single('image'), async (req, res, next) => {
  if (!req.file) return res.status(400).json({ error: 'Gambar tidak ditemukan' });

  try {
    const base64 = req.file.buffer.toString('base64');
    const dataUri = `data:${req.file.mimetype};base64,${base64}`;

    const config = await SiteConfig.getConfig();
    config.heroImage = dataUri;
    config.updatedAt = new Date();
    config.updatedBy = req.user._id;
    await config.save();

    res.json({ heroImage: dataUri });
  } catch (err) {
    next(err);
  }
});

router.delete('/site/hero-image', async (req, res, next) => {
  try {
    const config = await SiteConfig.getConfig();
    config.heroImage = '';
    config.updatedAt = new Date();
    config.updatedBy = req.user._id;
    await config.save();
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
