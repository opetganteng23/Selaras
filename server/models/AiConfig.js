const mongoose = require('mongoose');

const DEFAULT_MODEL = 'claude-sonnet-5-5';
const EFFORT_LEVELS = ['low', 'medium', 'high'];

const aiConfigSchema = new mongoose.Schema({
  key: { type: String, default: 'default', unique: true },
  model: { type: String, default: DEFAULT_MODEL },
  effort: { type: String, enum: EFFORT_LEVELS, default: 'low' },
  maxTokens: { type: Number, default: 4096, min: 1024, max: 16000 },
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

const AiConfig = mongoose.model('AiConfig', aiConfigSchema);
AiConfig.DEFAULT_MODEL = DEFAULT_MODEL;
AiConfig.EFFORT_LEVELS = EFFORT_LEVELS;

module.exports = AiConfig;
