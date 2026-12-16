const { getClients, isKeyProblem } = require('../config/anthropic');
const { buildSystemPrompt } = require('../prompts/system.prompt');
const Conversation = require('../models/Conversation');
const AiConfig = require('../models/AiConfig');
const { stripEmojiAndDashes } = require('../utils/sanitizeText');
const { recordSessionStat } = require('./stats.service');
const { syncAutoCase } = require('./autoCase.service');
const { retrieveKnowledge, formatKnowledgeBlock } = require('./knowledge.service');

function extractMeta(content) {
  const parts = content.split('---META---');
  if (parts.length < 2) return {};
  try {
    return JSON.parse(parts[1].trim());
  } catch {
    return {};
  }
}

function cleanContent(content) {
  return stripEmojiAndDashes(content.split('---META---')[0].trim());
}

async function streamChatResponse(sessionId, userMessage, depth, res) {
  let conversation = await Conversation.findOne({ sessionId });
  if (!conversation) {
    conversation = new Conversation({ sessionId });
  }

  const historyMessages = conversation.messages.slice(-10).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const aiConfig = await AiConfig.getConfig();
  const basePrompt = buildSystemPrompt(depth) + (aiConfig.extraInstructions ? `\n${aiConfig.extraInstructions}` : '');

  // Pull the most relevant admin-curated knowledge into this turn's prompt.
  let knowledgeBlock = '';
  try {
    const lastUserTurns = conversation.messages.filter((m) => m.role === 'user').slice(-2).map((m) => m.content);
    const query = [...lastUserTurns, userMessage, userMessage].join('\n');
    const entries = await retrieveKnowledge(query, {
      kbgoTypes: conversation.kbgoTypes,
      riskLevel: conversation.riskLevel,
    });
    knowledgeBlock = formatKnowledgeBlock(entries);
  } catch (err) {
    console.error('Knowledge retrieval error:', err.message);
  }
  const systemPrompt = basePrompt + knowledgeBlock;

  const messages = [
    ...historyMessages,
    { role: 'user', content: userMessage },
  ];

  // Old configs saved from the Groq era hold a non-Claude model name, so fall back
  // to the default Claude model in that case.
  const configuredModel = aiConfig.model || process.env.ANTHROPIC_MODEL || '';
  const model = configuredModel.startsWith('claude-') ? configuredModel : AiConfig.DEFAULT_MODEL;
  const effort = AiConfig.EFFORT_LEVELS.includes(aiConfig.effort) ? aiConfig.effort : 'low';
  const maxTokens = Math.max(aiConfig.maxTokens || 0, 1024);

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const request = {
    model,
    max_tokens: maxTokens,
    system: systemPrompt,
    messages,
    output_config: { effort },
    // If a safety classifier declines, the API retries on a fallback model in the same call.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
  };

  // Yield only the visible answer text; thinking blocks are skipped. If a key fails
  // before any output (invalid or out of credit), retry with the next available key.
  async function* textTokens() {
    const candidates = getClients(aiConfig);
    if (!candidates.length) throw new Error('API key belum dikonfigurasi');
    for (let i = 0; i < candidates.length; i++) {
      let started = false;
      try {
        const stream = candidates[i].client.beta.messages.stream(request);
        for await (const event of stream) {
          if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
            started = true;
            yield event.delta.text;
          }
        }
        return;
      } catch (err) {
        if (started || i === candidates.length - 1 || !isKeyProblem(err)) throw err;
        console.error(`AI key (${candidates[i].source}) gagal, mencoba key berikutnya:`, err.apiMessage || err.message);
      }
    }
  }

  const META_MARKER = '---META---';
  let fullContent = '';
  let sentLength = 0;
  let metaStarted = false;

  for await (const token of textTokens()) {
    if (!token) continue;
    fullContent += token;
    if (metaStarted) continue;

    const searchFrom = Math.max(0, sentLength - (META_MARKER.length - 1));
    const markerIndex = fullContent.indexOf(META_MARKER, searchFrom);

    if (markerIndex !== -1) {
      const toSend = fullContent.slice(sentLength, markerIndex);
      sentLength = fullContent.length;
      metaStarted = true;
      const visible = stripEmojiAndDashes(toSend);
      if (visible) {
        res.write(`data: ${JSON.stringify({ type: 'token', content: visible })}\n\n`);
      }
      continue;
    }

    // Marker could still be split across the next chunk, hold back a tail
    // long enough to contain a partial marker until it is ruled out.
    const safeEnd = Math.max(sentLength, fullContent.length - (META_MARKER.length - 1));
    if (safeEnd > sentLength) {
      const toSend = fullContent.slice(sentLength, safeEnd);
      sentLength = safeEnd;
      const visible = stripEmojiAndDashes(toSend);
      if (visible) {
        res.write(`data: ${JSON.stringify({ type: 'token', content: visible })}\n\n`);
      }
    }
  }

  if (!metaStarted && sentLength < fullContent.length) {
    const visible = stripEmojiAndDashes(fullContent.slice(sentLength));
    if (visible) {
      res.write(`data: ${JSON.stringify({ type: 'token', content: visible })}\n\n`);
    }
  }

  const meta = extractMeta(fullContent);
  const cleanedContent = cleanContent(fullContent);

  conversation.messages.push({ role: 'user', content: userMessage, depth });
  conversation.messages.push({
    role: 'assistant',
    content: cleanedContent,
    depth,
    options: meta.options || [],
  });
  if (meta.riskLevel) conversation.riskLevel = meta.riskLevel;
  if (meta.kbgoTypes) conversation.kbgoTypes = meta.kbgoTypes;
  conversation.currentDepth = meta.suggestedDepth || depth;
  conversation.updatedAt = new Date();
  await conversation.save();
  recordSessionStat(conversation).catch((err) => console.error('Stat record error:', err.message));

  res.write(`data: ${JSON.stringify({ type: 'meta', ...meta })}\n\n`);
  res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
  // The reply is already delivered. Finish the anonymous case summary before closing the
  // connection so serverless hosts do not freeze the work mid-way.
  try {
    await syncAutoCase(conversation);
  } catch (err) {
    console.error('Auto case error:', err.message);
  }
  res.end();
}

module.exports = { streamChatResponse };
