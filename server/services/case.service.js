const Case = require('../models/Case');
const Conversation = require('../models/Conversation');
const { markSessionHandoff } = require('./stats.service');

async function createCase(sessionId, summary) {
  const conversation = await Conversation.findOne({ sessionId });
  if (!conversation) {
    const error = new Error('Sesi tidak ditemukan');
    error.status = 404;
    throw error;
  }

  const newCase = new Case({
    riskLevel: conversation.riskLevel,
    kbgoTypes: conversation.kbgoTypes,
    summary,
    conversationRef: sessionId,
  });

  await newCase.save();

  conversation.handoffConsent = true;
  conversation.handoffRequested = true;
  conversation.caseId = newCase._id;
  await conversation.save();
  await markSessionHandoff(sessionId).catch(() => {});

  return newCase;
}

module.exports = { createCase };
