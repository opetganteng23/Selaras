const mongoose = require('mongoose');

// Anonymous, content-free record of one chat session, kept for statistics.
// Conversations themselves expire after 24 hours; this keeps only counts and labels.
const chatSessionStatSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, unique: true },
  startedAt: { type: Date, required: true, index: true },
  lastActivityAt: { type: Date, required: true },
  userMessages: { type: Number, default: 0 },
  maxDepth: { type: Number, default: 1 },
  riskLevel: { type: String, enum: ['rendah', 'sedang', 'tinggi', 'krisis', null], default: null },
  peakRiskLevel: { type: String, enum: ['rendah', 'sedang', 'tinggi', 'krisis', null], default: null },
  kbgoTypes: [String],
  handoff: { type: Boolean, default: false },
});

module.exports = mongoose.model('ChatSessionStat', chatSessionStatSchema);
