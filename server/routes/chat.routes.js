const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { body, param, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');
const { streamChatResponse } = require('../services/chat.service');
const Conversation = require('../models/Conversation');

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: 'Terlalu banyak permintaan. Tunggu sebentar.' }
});

router.post('/session', async (req, res) => {
  const sessionId = uuidv4();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  res.json({ sessionId, expiresAt });
});

router.delete('/session/:sessionId', [
  param('sessionId').isUUID(4),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  await Conversation.deleteOne({ sessionId: req.params.sessionId });
  res.status(204).end();
});

router.post('/', chatLimiter, [
  body('message').trim().isLength({ min: 1, max: 2000 }),
  body('sessionId').isUUID(4),
  body('depth').isInt({ min: 1, max: 4 }),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { message, sessionId, depth } = req.body;

  try {
    await streamChatResponse(sessionId, message, depth, res);
  } catch (err) {
    console.error('Chat error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Terjadi kesalahan. Coba lagi.' });
    } else if (!res.writableEnded) {
      // The stream already started, so close it with a readable message instead of hanging.
      res.write(`data: ${JSON.stringify({ type: 'token', content: ' Maaf, terjadi kesalahan. Coba kirim ulang pesanmu.' })}\n\n`);
      res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
      res.end();
    }
  }
});

module.exports = router;
