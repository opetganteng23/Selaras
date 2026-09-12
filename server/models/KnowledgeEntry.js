const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  category: {
    type: String,
    enum: ['kbgo_type', 'action_guide', 'platform_report', 'legal_info', 'emotional_support', 'evidence_guide', 'referral'],
    required: true,
  },
  title: { type: String, required: true },
  content: { type: String, required: true },
  tags: [String],
  riskLevels: [String],
  updatedAt: { type: Date, default: Date.now },
  isActive: { type: Boolean, default: true },
});

schema.index({ category: 1, isActive: 1 });
schema.index({ tags: 1 });

module.exports = mongoose.model('KnowledgeEntry', schema);
