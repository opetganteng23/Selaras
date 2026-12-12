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
