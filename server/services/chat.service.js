const groq = require('../config/groq');
const { buildSystemPrompt } = require('../prompts/system.prompt');
const Conversation = require('../models/Conversation');
const AiConfig = require('../models/AiConfig');
const { stripEmojiAndDashes } = require('../utils/sanitizeText');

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
  const systemPrompt = buildSystemPrompt(depth) + (aiConfig.extraInstructions ? `\n${aiConfig.extraInstructions}` : '');

  const messages = [
    { role: 'system', content: systemPrompt },
    ...historyMessages,
    { role: 'user', content: userMessage },
  ];

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const stream = await groq.chat.completions.create({
    model: aiConfig.model || process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
    messages,
    max_tokens: aiConfig.maxTokens || 1024,
    temperature: aiConfig.temperature ?? 0.4,
    stream: true,
  });

  let fullContent = '';

  for await (const chunk of stream) {
    const token = chunk.choices[0]?.delta?.content || '';
    if (token) {
      fullContent += token;
      const visibleToken = stripEmojiAndDashes(token.replace('---META---', ''));
      if (visibleToken) {
        res.write(`data: ${JSON.stringify({ type: 'token', content: visibleToken })}\n\n`);
      }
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

  res.write(`data: ${JSON.stringify({ type: 'meta', ...meta })}\n\n`);
  res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
  res.end();
}

module.exports = { streamChatResponse };
