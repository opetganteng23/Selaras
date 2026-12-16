const Case = require('../models/Case');
const { getClients, isKeyProblem } = require('../config/anthropic');
const AiConfig = require('../models/AiConfig');

const SUMMARY_MODEL = 'claude-haiku-5-5';
const RISK_ORDER = ['rendah', 'sedang', 'tinggi', 'krisis'];
const MIN_USER_MESSAGES = 2;
const RESUMMARIZE_EVERY = 3;

const SUMMARY_PROMPT = `Kamu menyusun ringkasan kasus anonim untuk pendamping manusia di layanan Selaras (pendampingan korban Kekerasan Berbasis Gender Online). Kamu menerima percakapan antara pengguna dan chatbot Si Laras.

Tulis ringkasan dalam Bahasa Indonesia, sudut pandang ketiga ("pengguna"), padat dan faktual, maksimal 900 karakter, setiap label singkat, dengan label berikut (lewati label yang tidak ada informasinya):
Masalah inti: ...
Jenis kejadian: ...
Kronologi singkat: ...
Status ancaman: (masih berlangsung / sudah berhenti / tidak jelas, dan batas waktu bila ada)
Bukti dan tindakan yang sudah dilakukan: ...
Kondisi dan kebutuhan pengguna: ...
Catatan untuk pendamping: ...

Aturan:
- Hanya gunakan isi percakapan. Jangan menambah dugaan atau diagnosis, dan jangan menyimpulkan siapa yang bersalah
- Kasus ini anonim. Jangan menulis nama siapa pun, termasuk nama pengguna sendiri atau nama samaran, juga nomor telepon, email, alamat, nama akun, tautan, atau data pengenal lain. Gantilah dengan deskripsi umum seperti "pengguna", "pelaku", "teman kampus", "akun media sosial". Jangan menulis "Identitas pelaku yang diketahui" atau mengulang data pengenal sama sekali
- Pengguna anonim dan pendamping tidak punya kontaknya, jadi jangan menyarankan "menghubungi pengguna". Catatan untuk pendamping berisi hal yang perlu diperhatikan, misalnya tingkat urgensi, pola kasus, atau bahan pengetahuan yang sebaiknya tersedia untuk kasus serupa
- Jangan gunakan emoji atau tanda hubung panjang
- Keluarkan hanya teks ringkasan`;

// Defence in depth: strip anything that still looks like contact data or a link.
function scrub(text) {
  let out = text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email disamarkan]')
    .replace(/https?:\/\/\S+/gi, '[tautan disamarkan]')
    // Indonesian mobile numbers, with or without +62 and separators. Money like "Rp2.000.000" is left alone.
    .replace(/(\+?62|\b0)[\s-]?8\d{1,2}[\s-]?\d{3,4}[\s-]?\d{2,5}/g, '[nomor disamarkan]')
    .replace(/@[\w.]{3,}/g, '[akun disamarkan]')
    .replace(/\u2014|\u2013/g, ',')
    .trim();
  if (out.length > 1500) {
    out = out.slice(0, 1500);
    const cut = Math.max(out.lastIndexOf('. '), out.lastIndexOf('\n'));
    if (cut > 800) out = out.slice(0, cut + 1);
  }
  return out;
}

function transcript(conversation) {
  return conversation.messages
    .slice(-30)
    .map((m) => `${m.role === 'user' ? 'Pengguna' : 'Si Laras'}: ${m.content}`)
    .join('\n');
}

async function generateSummary(conversation) {
  const aiConfig = await AiConfig.getConfig();
  const candidates = getClients(aiConfig);
  if (!candidates.length) throw new Error('API key belum dikonfigurasi');
  const request = {
    model: SUMMARY_MODEL,
    max_tokens: 1200,
    thinking: { type: 'disabled' },
    system: SUMMARY_PROMPT,
    messages: [{ role: 'user', content: transcript(conversation) }],
  };
  for (let i = 0; i < candidates.length; i++) {
    try {
      const r = await candidates[i].client.messages.create(request);
      return scrub(r.content.filter((b) => b.type === 'text').map((b) => b.text).join(''));
    } catch (err) {
      if (i === candidates.length - 1 || !isKeyProblem(err)) throw err;
    }
  }
  return '';
}

// Creates or refreshes the anonymous case for a conversation where the user has shared
// a situation. Runs after each chat turn but only calls the model when it is worthwhile.
async function syncAutoCase(conversation) {
  if (!conversation.riskLevel) return null;
  const userCount = conversation.messages.filter((m) => m.role === 'user').length;
  if (userCount < MIN_USER_MESSAGES) return null;

  let existing = conversation.caseId ? await Case.findById(conversation.caseId) : null;
  const escalated = existing
    && RISK_ORDER.indexOf(conversation.riskLevel) > RISK_ORDER.indexOf(existing.riskLevel || 'rendah');
  const grown = existing && userCount - (existing.summarizedUserMessages || 0) >= RESUMMARIZE_EVERY;

  // Always keep risk level and type labels current, even when not re-summarising.
  if (existing && !escalated && !grown) {
    if (existing.riskLevel !== conversation.riskLevel || existing.kbgoTypes.join() !== conversation.kbgoTypes.join()) {
      existing.riskLevel = conversation.riskLevel;
      existing.kbgoTypes = conversation.kbgoTypes;
      await existing.save();
    }
    return existing;
  }

  const summary = await generateSummary(conversation);
  if (!summary) return existing;

  if (!existing) {
    existing = new Case({
      source: 'auto',
      contactRequested: false,
      conversationRef: conversation.sessionId,
    });
  }
  existing.riskLevel = conversation.riskLevel;
  existing.kbgoTypes = conversation.kbgoTypes;
  existing.summary = summary;
  existing.summarizedUserMessages = userCount;
  existing.summarizedAt = new Date();
  await existing.save();

  if (!conversation.caseId) {
    conversation.caseId = existing._id;
    await conversation.save();
  }
  return existing;
}

module.exports = { syncAutoCase, generateSummary, scrub };
