const ChatSessionStat = require('../models/ChatSessionStat');
const Conversation = require('../models/Conversation');
const Case = require('../models/Case');

const TZ_OFFSET_MS = 7 * 60 * 60 * 1000; // Asia/Jakarta, no DST
const DAY_MS = 24 * 60 * 60 * 1000;

const RISK_ORDER = ['rendah', 'sedang', 'tinggi', 'krisis'];
const RISK_LABELS = { rendah: 'Rendah', sedang: 'Sedang', tinggi: 'Tinggi', krisis: 'Krisis' };

const KBGO_LABELS = {
  pelecehan_online: 'Pelecehan online',
  sextortion: 'Sextortion',
  ncii: 'NCII (konten intim tanpa izin)',
  doxing: 'Doxing',
  cyberstalking: 'Cyberstalking',
  impersonasi: 'Impersonasi akun',
  peretasan_akun: 'Peretasan akun',
  lainnya: 'Lainnya',
};
const KBGO_ORDER = Object.keys(KBGO_LABELS);

const STATUS_LABELS = { open: 'Terbuka', in_progress: 'Diproses', closed: 'Selesai' };
const STATUS_ORDER = ['open', 'in_progress', 'closed'];
const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

// ---------- Recording ----------

function riskRank(level) {
  return RISK_ORDER.indexOf(level);
}

function normalizeType(raw) {
  if (!raw) return null;
  const key = String(raw).trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (KBGO_LABELS[key]) return key;
  if (key.includes('ncii') || key.includes('intim')) return 'ncii';
  if (key.includes('pelecehan')) return 'pelecehan_online';
  if (key.includes('retas') || key.includes('hack')) return 'peretasan_akun';
  if (key.includes('impersonasi') || key.includes('palsu')) return 'impersonasi';
  if (key.includes('stalk') || key.includes('kuntit')) return 'cyberstalking';
  if (key.includes('dox')) return 'doxing';
  if (key.includes('sextortion') || key.includes('peras')) return 'sextortion';
  return 'lainnya';
}

function normalizeTypes(list) {
  const out = new Set();
  (list || []).forEach((t) => {
    const n = normalizeType(t);
    if (n) out.add(n);
  });
  return [...out];
}

// Called after every chat turn. Stores no message content.
async function recordSessionStat(conversation) {
  const userMessages = conversation.messages.filter((m) => m.role === 'user').length;
  const maxDepth = conversation.messages.reduce((max, m) => Math.max(max, m.depth || 1), 1);
  const existing = await ChatSessionStat.findOne({ sessionId: conversation.sessionId }).lean();
  const current = conversation.riskLevel || null;
  const peak = existing && riskRank(existing.peakRiskLevel) > riskRank(current) ? existing.peakRiskLevel : current;
  const types = normalizeTypes([...(existing?.kbgoTypes || []), ...(conversation.kbgoTypes || [])]);

  await ChatSessionStat.updateOne(
    { sessionId: conversation.sessionId },
    {
      $set: {
        lastActivityAt: new Date(),
        userMessages,
        maxDepth,
        riskLevel: current,
        peakRiskLevel: peak,
        kbgoTypes: types,
        handoff: Boolean(conversation.handoffConsent || existing?.handoff),
      },
      $setOnInsert: { startedAt: conversation.createdAt || new Date() },
    },
    { upsert: true }
  );
}

async function markSessionHandoff(sessionId) {
  await ChatSessionStat.updateOne({ sessionId }, { $set: { handoff: true } });
}

let backfillDone = false;
// Copy whatever unexpired conversations exist into the stats collection once per process.
async function backfillOnce() {
  if (backfillDone) return;
  backfillDone = true;
  const conversations = await Conversation.find({}, { messages: 1, sessionId: 1, createdAt: 1, riskLevel: 1, kbgoTypes: 1, handoffConsent: 1 });
  for (const conversation of conversations) {
    // eslint-disable-next-line no-await-in-loop
    await recordSessionStat(conversation).catch(() => {});
  }
}

// ---------- Aggregation ----------

function localDate(date) {
  return new Date(new Date(date).getTime() + TZ_OFFSET_MS);
}

function dayKey(date) {
  return localDate(date).toISOString().slice(0, 10);
}

function parseLocalDay(key, endOfDay = false) {
  const base = new Date(`${key}T00:00:00.000Z`).getTime() - TZ_OFFSET_MS;
  return new Date(endOfDay ? base + DAY_MS - 1 : base);
}

function bucketKey(date, granularity) {
  const d = localDate(date);
  if (granularity === 'month') return d.toISOString().slice(0, 7);
  if (granularity === 'week') {
    const weekday = (d.getUTCDay() + 6) % 7; // Monday = 0
    const monday = new Date(d.getTime() - weekday * DAY_MS);
    return monday.toISOString().slice(0, 10);
  }
  return d.toISOString().slice(0, 10);
}

function bucketLabel(key, granularity) {
  if (granularity === 'month') {
    const [y, m] = key.split('-');
    return `${MONTHS[Number(m) - 1]} ${y}`;
  }
  const [, m, d] = key.split('-');
  return granularity === 'week' ? `Mg ${Number(d)} ${MONTHS[Number(m) - 1]}` : `${Number(d)} ${MONTHS[Number(m) - 1]}`;
}

function listBuckets(from, to, granularity) {
  const keys = [];
  let cursor = from.getTime();
  const seen = new Set();
  while (cursor <= to.getTime()) {
    const key = bucketKey(new Date(cursor), granularity);
    if (!seen.has(key)) {
      seen.add(key);
      keys.push(key);
    }
    cursor += DAY_MS;
  }
  return keys;
}

function pct(part, whole) {
  return whole ? (part / whole) * 100 : 0;
}

function change(current, previous) {
  if (!previous) return null;
  return ((current - previous) / previous) * 100;
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function isHighRisk(level) {
  return level === 'tinggi' || level === 'krisis';
}

function sessionRisk(s) {
  return s.peakRiskLevel || s.riskLevel || null;
}

function resolveRange({ from, to } = {}, now = new Date()) {
  const todayKey = dayKey(now);
  const toKey = to || todayKey;
  const fromKey = from || dayKey(new Date(parseLocalDay(toKey).getTime() - 29 * DAY_MS));
  const start = parseLocalDay(fromKey);
  const end = parseLocalDay(toKey, true);
  const days = Math.max(1, Math.round((end.getTime() + 1 - start.getTime()) / DAY_MS));
  const granularity = days <= 45 ? 'day' : days <= 200 ? 'week' : 'month';
  const prevEnd = new Date(start.getTime() - 1);
  const prevStart = new Date(start.getTime() - days * DAY_MS);
  return { fromKey, toKey, start, end, days, granularity, prevStart, prevEnd };
}

// Pure function: everything the dashboard and exports show is computed here.
function buildStats({ sessions, cases, range, now = new Date() }) {
  const inRange = (d) => d >= range.start && d <= range.end;
  const inPrev = (d) => d >= range.prevStart && d <= range.prevEnd;

  const cur = sessions.filter((s) => inRange(new Date(s.startedAt)));
  const prev = sessions.filter((s) => inPrev(new Date(s.startedAt)));
  const curCases = cases.filter((c) => inRange(new Date(c.createdAt)));
  const prevCases = cases.filter((c) => inPrev(new Date(c.createdAt)));

  const userMessages = cur.reduce((sum, s) => sum + (s.userMessages || 0), 0);
  const highRisk = cur.filter((s) => isHighRisk(sessionRisk(s))).length;
  const prevHighRisk = prev.filter((s) => isHighRisk(sessionRisk(s))).length;
  const handoffSessions = cur.filter((s) => s.handoff).length;

  const closedInRange = cases.filter((c) => c.closedAt && inRange(new Date(c.closedAt)));
  const resolutionHours = closedInRange.map((c) => (new Date(c.closedAt) - new Date(c.createdAt)) / 3.6e6).filter((h) => h >= 0);

  const openNow = cases.filter((c) => c.status === 'open').length;
  const inProgressNow = cases.filter((c) => c.status === 'in_progress').length;

  const kpi = {
    sessions: cur.length,
    userMessages,
    avgMessages: cur.length ? userMessages / cur.length : 0,
    cases: curCases.length,
    handoffRate: pct(curCases.length, cur.length),
    handoffSessions,
    highRisk,
    highRiskShare: pct(highRisk, cur.length),
    crisis: cur.filter((s) => sessionRisk(s) === 'krisis').length,
    openNow,
    inProgressNow,
    backlogNow: openNow + inProgressNow,
    closedInRange: closedInRange.length,
    medianResolutionHours: median(resolutionHours),
    prev: { sessions: prev.length, cases: prevCases.length, highRisk: prevHighRisk, highRiskShare: pct(prevHighRisk, prev.length) },
  };
  kpi.change = {
    sessions: change(kpi.sessions, kpi.prev.sessions),
    cases: change(kpi.cases, kpi.prev.cases),
    highRisk: change(kpi.highRisk, kpi.prev.highRisk),
  };

  // Trend
  const keys = listBuckets(range.start, range.end, range.granularity);
  const trendMap = Object.fromEntries(keys.map((k) => [k, { key: k, label: bucketLabel(k, range.granularity), sessions: 0, cases: 0, highRisk: 0 }]));
  cur.forEach((s) => {
    const t = trendMap[bucketKey(s.startedAt, range.granularity)];
    if (t) {
      t.sessions += 1;
      if (isHighRisk(sessionRisk(s))) t.highRisk += 1;
    }
  });
  curCases.forEach((c) => {
    const t = trendMap[bucketKey(c.createdAt, range.granularity)];
    if (t) t.cases += 1;
  });
  const trend = keys.map((k) => trendMap[k]);

  // KBGO types
  const typeCount = (list, getTypes) => {
    const counts = Object.fromEntries(KBGO_ORDER.map((k) => [k, 0]));
    list.forEach((item) => normalizeTypes(getTypes(item)).forEach((t) => { counts[t] += 1; }));
    return counts;
  };
  const sessTypes = typeCount(cur, (s) => s.kbgoTypes);
  const caseTypes = typeCount(curCases, (c) => c.kbgoTypes);
  const prevSessTypes = typeCount(prev, (s) => s.kbgoTypes);
  const identified = cur.filter((s) => normalizeTypes(s.kbgoTypes).length).length;
  const kbgoTypes = KBGO_ORDER.map((k) => ({
    key: k,
    label: KBGO_LABELS[k],
    sessions: sessTypes[k],
    cases: caseTypes[k],
    share: pct(sessTypes[k], identified),
    handoffRate: pct(caseTypes[k], sessTypes[k]),
    change: change(sessTypes[k], prevSessTypes[k]),
    highRisk: cur.filter((s) => isHighRisk(sessionRisk(s)) && normalizeTypes(s.kbgoTypes).includes(k)).length,
  })).sort((a, b) => b.sessions - a.sessions || b.cases - a.cases);

  // Risk levels
  const risk = [...RISK_ORDER, null].map((level) => {
    const sess = cur.filter((s) => (sessionRisk(s) || null) === level);
    const cs = curCases.filter((c) => (c.riskLevel || null) === level);
    return {
      key: level || 'belum',
      label: level ? RISK_LABELS[level] : 'Belum dinilai',
      sessions: sess.length,
      cases: cs.length,
      share: pct(sess.length, cur.length),
      handoffRate: pct(cs.length, sess.length),
    };
  });

  // Case status (cases created in range)
  const caseStatus = STATUS_ORDER.map((st) => ({ key: st, label: STATUS_LABELS[st], count: curCases.filter((c) => c.status === st).length }));

  // Type x risk (sessions)
  const typeByRisk = {
    risks: RISK_ORDER.map((r) => ({ key: r, label: RISK_LABELS[r] })),
    rows: KBGO_ORDER.map((t) => ({
      key: t,
      label: KBGO_LABELS[t],
      cells: RISK_ORDER.map((r) => cur.filter((s) => sessionRisk(s) === r && normalizeTypes(s.kbgoTypes).includes(t)).length),
    })).filter((row) => row.cells.some(Boolean)),
  };

  // Weekday x hour heatmap (local time)
  const heat = Array.from({ length: 7 }, () => Array(24).fill(0));
  cur.forEach((s) => {
    const d = localDate(s.startedAt);
    heat[(d.getUTCDay() + 6) % 7][d.getUTCHours()] += 1;
  });
  const heatmap = { weekdays: WEEKDAYS, cells: heat, max: Math.max(0, ...heat.flat()) };
  const hourTotals = Array.from({ length: 24 }, (_, h) => heat.reduce((sum, row) => sum + row[h], 0));
  const peakHour = hourTotals.indexOf(Math.max(...hourTotals));
  const nightSessions = hourTotals.slice(0, 6).reduce((a, b) => a + b, 0) + hourTotals[22] + hourTotals[23];

  // Engagement
  const engagementBuckets = [
    { label: '1 pesan', min: 0, max: 1 },
    { label: '2 sampai 3', min: 2, max: 3 },
    { label: '4 sampai 6', min: 4, max: 6 },
    { label: '7 sampai 10', min: 7, max: 10 },
    { label: 'Lebih dari 10', min: 11, max: Infinity },
  ].map((b) => ({ label: b.label, sessions: cur.filter((s) => (s.userMessages || 0) >= b.min && (s.userMessages || 0) <= b.max).length }));
  const depthLabels = { 1: 'Jawaban cepat', 2: 'Panduan praktis', 3: 'Pendampingan situasi', 4: 'Informasi khusus' };
  const depth = [1, 2, 3, 4].map((d) => ({ depth: d, label: depthLabels[d], sessions: cur.filter((s) => (s.maxDepth || 1) === d).length }));

  // Open-case aging (current backlog)
  const backlog = cases.filter((c) => c.status !== 'closed');
  const ageDays = (c) => (now - new Date(c.createdAt)) / DAY_MS;
  const caseAging = [
    { label: 'Kurang dari 1 hari', min: 0, max: 1 },
    { label: '1 sampai 3 hari', min: 1, max: 3 },
    { label: '3 sampai 7 hari', min: 3, max: 7 },
    { label: '7 sampai 14 hari', min: 7, max: 14 },
    { label: 'Lebih dari 14 hari', min: 14, max: Infinity },
  ].map((b) => ({
    label: b.label,
    open: backlog.filter((c) => c.status === 'open' && ageDays(c) >= b.min && ageDays(c) < b.max).length,
    inProgress: backlog.filter((c) => c.status === 'in_progress' && ageDays(c) >= b.min && ageDays(c) < b.max).length,
  }));
  const oldestOpenDays = backlog.length ? Math.max(...backlog.map(ageDays)) : 0;

  // Resolution time by type
  const resolutionByType = KBGO_ORDER.map((t) => {
    const hours = closedInRange.filter((c) => normalizeTypes(c.kbgoTypes).includes(t)).map((c) => (new Date(c.closedAt) - new Date(c.createdAt)) / 3.6e6);
    return { key: t, label: KBGO_LABELS[t], closed: hours.length, medianHours: median(hours) };
  }).filter((r) => r.closed);

  // Insights, written in plain Indonesian for the dashboard and the PPT
  const notes = [];
  const fmt = (n, d = 0) => Number(n || 0).toLocaleString('id-ID', { maximumFractionDigits: d, minimumFractionDigits: d });
  if (kpi.sessions) {
    notes.push(`${fmt(kpi.sessions)} sesi percakapan dengan rata-rata ${fmt(kpi.avgMessages, 1)} pesan per sesi${kpi.change.sessions != null ? `, ${kpi.change.sessions >= 0 ? 'naik' : 'turun'} ${fmt(Math.abs(kpi.change.sessions), 0)}% dibanding periode sebelumnya` : ''}.`);
    const topType = kbgoTypes.find((t) => t.sessions);
    if (topType) notes.push(`Jenis KBGO terbanyak adalah ${topType.label} (${fmt(topType.share, 0)}% dari sesi yang teridentifikasi).`);
    notes.push(`${fmt(kpi.highRiskShare, 0)}% sesi berada di risiko tinggi atau krisis (${fmt(kpi.highRisk)} sesi, ${fmt(kpi.crisis)} krisis).`);
    notes.push(`${fmt(kpi.cases)} sesi diteruskan ke pendamping manusia, tingkat handoff ${fmt(kpi.handoffRate, 1)}%.`);
    if (hourTotals[peakHour]) notes.push(`Jam paling ramai pukul ${String(peakHour).padStart(2, '0')}.00 WIB; ${fmt(pct(nightSessions, kpi.sessions), 0)}% sesi terjadi malam hari (22.00 sampai 06.00).`);
  } else {
    notes.push('Belum ada sesi percakapan pada periode ini.');
  }
  if (kpi.backlogNow) notes.push(`${fmt(kpi.backlogNow)} kasus belum selesai saat ini; kasus tertua sudah ${fmt(oldestOpenDays, 0)} hari.`);
  if (kpi.medianResolutionHours != null) notes.push(`Median waktu penyelesaian kasus ${fmt(kpi.medianResolutionHours / 24, 1)} hari (${fmt(kpi.closedInRange)} kasus selesai).`);

  return {
    generatedAt: now,
    range: { from: range.fromKey, to: range.toKey, days: range.days, granularity: range.granularity },
    kpi,
    trend,
    kbgoTypes,
    risk,
    caseStatus,
    typeByRisk,
    heatmap,
    peakHour: hourTotals[peakHour] ? peakHour : null,
    nightShare: pct(nightSessions, kpi.sessions),
    engagement: engagementBuckets,
    depth,
    caseAging,
    oldestOpenDays,
    resolutionByType,
    notes,
  };
}

async function computeStats(query = {}, now = new Date()) {
  await backfillOnce();
  const range = resolveRange(query, now);
  const [sessions, cases] = await Promise.all([
    ChatSessionStat.find({ startedAt: { $gte: range.prevStart, $lte: range.end } }).lean(),
    Case.find({ $or: [{ source: { $ne: 'auto' } }, { contactRequested: true }] }, { createdAt: 1, status: 1, riskLevel: 1, kbgoTypes: 1, closedAt: 1 }).lean(),
  ]);
  return buildStats({ sessions, cases, range, now });
}

module.exports = {
  computeStats,
  buildStats,
  resolveRange,
  recordSessionStat,
  markSessionHandoff,
  normalizeTypes,
  KBGO_LABELS,
  RISK_LABELS,
  STATUS_LABELS,
};
