const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  depth: Number,
  options: [String],
});

const conversationSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, unique: true, index: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, default: () => new Date(Date.now() + 24 * 60 * 60 * 1000) },
  riskLevel: {
    type: String,
    enum: ['rendah', 'sedang', 'tinggi', 'krisis'],
    default: null
  },
  kbgoTypes: [String],
  currentDepth: { type: Number, default: 1 },
  messages: [messageSchema],
  handoffRequested: { type: Boolean, default: false },
  handoffConsent: { type: Boolean, default: false },
  caseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Case' },
});

conversationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
conversationSchema.index({ riskLevel: 1, createdAt: -1 });

module.exports = mongoose.model('Conversation', conversationSchema);
