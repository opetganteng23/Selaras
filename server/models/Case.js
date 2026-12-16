const mongoose = require('mongoose');

const caseSchema = new mongoose.Schema({
  ticketNumber: { type: String, unique: true },
  createdAt: { type: Date, default: Date.now },
  status: {
    type: String,
    enum: ['open', 'in_progress', 'closed'],
    default: 'open'
  },
  riskLevel: String,
  kbgoTypes: [String],
  summary: String,
  // 'auto': written by the system from an anonymous conversation. 'manual': the user
  // asked to be contacted and wrote their own summary.
  source: { type: String, enum: ['manual', 'auto'], default: 'manual' },
  contactRequested: { type: Boolean, default: true },
  userSummary: String,
  summarizedUserMessages: { type: Number, default: 0 },
  summarizedAt: Date,
  conversationRef: String,
  notes: String,
  statusChangedAt: Date,
  closedAt: Date,
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser' },
});

caseSchema.pre('save', function (next) {
  if (!this.ticketNumber) {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(Math.random() * 9000 + 1000);
    this.ticketNumber = `KBGO-${date}-${rand}`;
  }
  next();
});

module.exports = mongoose.model('Case', caseSchema);
