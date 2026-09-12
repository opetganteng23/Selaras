const KnowledgeEntry = require('../models/KnowledgeEntry');

async function findByCategory(category) {
  return KnowledgeEntry.find({ category, isActive: true }).lean();
}

async function findByTags(tags) {
  return KnowledgeEntry.find({ tags: { $in: tags }, isActive: true }).lean();
}

module.exports = { findByCategory, findByTags };
