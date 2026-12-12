const Anthropic = require('@anthropic-ai/sdk');

// Reads ANTHROPIC_API_KEY from the environment.
const anthropic = new Anthropic();

module.exports = anthropic;
