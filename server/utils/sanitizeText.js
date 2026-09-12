const EMOJI_PATTERN = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu;
const EM_EN_DASH_PATTERN = /[–—]/g;

function stripEmojiAndDashes(text) {
  if (!text) return text;
  return text
    .replace(EMOJI_PATTERN, '')
    .replace(EM_EN_DASH_PATTERN, ',')
    .replace(/[ \t]{2,}/g, ' ');
}

module.exports = { stripEmojiAndDashes };
