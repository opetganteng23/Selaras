const mongoose = require('mongoose');

const aiConfigSchema = new mongoose.Schema({
  key: { type: String, default: 'default', unique: true },
  model: { type: String, default: 'llama-3.3-70b-versatile' },
  temperature: { type: Number, default: 0.4, min: 0, max: 1 },
  maxTokens: { type: Number, default: 1024, min: 128, max: 4096 },
  extraInstructions: { type: String, default: '' },
  updatedAt: { type: Date, default: Date.now },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser' },
});

async function getConfig() {
  let config = await mongoose.model('AiConfig').findOne({ key: 'default' });
  if (!config) {
    config = await mongoose.model('AiConfig').create({ key: 'default' });
  }
  return config;
}

aiConfigSchema.statics.getConfig = getConfig;

module.exports = mongoose.model('AiConfig', aiConfigSchema);
