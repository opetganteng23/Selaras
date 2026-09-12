const mongoose = require('mongoose');

const siteConfigSchema = new mongoose.Schema({
  key: { type: String, default: 'default', unique: true },
  heroImage: { type: String, default: '' }, // data URI base64, kosong berarti pakai tampilan bawaan
  updatedAt: { type: Date, default: Date.now },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser' },
});

async function getConfig() {
  let config = await mongoose.model('SiteConfig').findOne({ key: 'default' });
  if (!config) {
    config = await mongoose.model('SiteConfig').create({ key: 'default' });
  }
  return config;
}

siteConfigSchema.statics.getConfig = getConfig;

module.exports = mongoose.model('SiteConfig', siteConfigSchema);
