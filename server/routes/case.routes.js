const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { createCase } = require('../services/case.service');

router.post('/', [
  body('sessionId').isUUID(4),
  body('consent').isBoolean().equals('true'),
  body('summary').trim().isLength({ min: 10, max: 1000 }),
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  try {
    const { sessionId, summary } = req.body;
    const newCase = await createCase(sessionId, summary);

    res.status(201).json({
      ticketNumber: newCase.ticketNumber,
      status: newCase.status,
      message: 'Ringkasan kasus telah diterima. Pendamping akan segera menghubungi.',
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
