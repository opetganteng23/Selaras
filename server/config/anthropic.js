const Anthropic = require('@anthropic-ai/sdk');
const { decrypt } = require('../utils/secretBox');

const clients = new Map();

function clientFor(apiKey) {
  if (!clients.has(apiKey)) clients.set(apiKey, new Anthropic({ apiKey }));
  return clients.get(apiKey);
}

// Ordered list of usable clients: the key saved from the admin panel first,
// then ANTHROPIC_API_KEY from the environment as a fallback.
function getClients(aiConfig) {
  const list = [];
  const dbKey = aiConfig && aiConfig.apiKeyEnc ? decrypt(aiConfig.apiKeyEnc) : null;
  if (dbKey) list.push({ source: 'admin', client: clientFor(dbKey) });
  const envKey = (process.env.ANTHROPIC_API_KEY || '').trim();
  if (envKey && envKey !== dbKey) list.push({ source: 'env', client: clientFor(envKey) });
  return list;
}

// Errors where trying another key can help: bad/revoked key or no credit left.
function isKeyProblem(err) {
  const msg = String((err && (err.apiMessage || err.message)) || '');
  return err && (err.status === 401 || err.status === 403 || /credit balance/i.test(msg));
}

module.exports = { clientFor, getClients, isKeyProblem };
