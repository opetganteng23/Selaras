const ExcelJS = require('exceljs');
const PptxGenJS = require('pptxgenjs');

// Aggregate-only exports. No chat content, no identities, and small cells (1 to 4)
// in cross tabulations are masked so individual cases cannot be singled out.
const SMALL_CELL = 5;
const mask = (n) => (n > 0 && n < SMALL_CELL ? `<${SMALL_CELL}` : n);

const C = {
  deep: '3D1650', brand: '5E2A86', violet: '7A3FB8', lilac: 'B06FE0', pale: 'D4AAF7', light: 'F1E7FD',
  cloud: 'F7F8FC', ink: '2A1A35', soft: '6B5D78', line: 'E7E2EF', white: 'FFFFFF',
  teal: '1F9E89', amber: 'D98A1C', green: '2F8F63', red: 'C23B3B',
};
const RISK_COLORS = { rendah: C.pale, sedang: C.lilac, tinggi: C.violet, krisis: C.deep, belum: 'C9C3D3' };
const STATUS_COLORS = { open: C.violet, in_progress: C.teal, closed: C.amber };
const FONT = 'Calibri';
const SITE = 'Berani Bicara';
const AI = 'Silaras';

const ID = (n, d = 0) => Number(n || 0).toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
const PCT = (n, d = 1) => `${ID(n, d)}%`;
const DELTA = (v) => (v == null ? 'tidak ada data periode lalu' : `${v >= 0 ? '▲' : '▼'} ${ID(Math.abs(v), 0)}% vs periode lalu`);
const HOURS = (h) => (h == null ? '-' : h >= 48 ? `${ID(h / 24, 1)} hari` : `${ID(h, 1)} jam`);
const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const tgl = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
const period = (s) => `${tgl(s.range.from)} sampai ${tgl(s.range.to)}`;
const stamp = (date) => new Date(date).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });

// ---------------- Excel ----------------

async function buildStatsXlsx(s) {
  const wb = new ExcelJS.Workbook();
  wb.creator = SITE;
  wb.created = new Date(s.generatedAt);

  const headerFill = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${C.brand}` } };
  const zebra = { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${C.light}` } };

  const sheet = (name, title, columns, rows, opts = {}) => {
    const ws = wb.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 4 }] });
    ws.mergeCells(1, 1, 1, columns.length);
    ws.getCell(1, 1).value = title;
    ws.getCell(1, 1).font = { name: FONT, size: 14, bold: true, color: { argb: `FF${C.deep}` } };
    ws.mergeCells(2, 1, 2, columns.length);
    ws.getCell(2, 1).value = `${SITE} · ${period(s)}${opts.note ? ` · ${opts.note}` : ''}`;
    ws.getCell(2, 1).font = { name: FONT, size: 10, color: { argb: `FF${C.soft}` } };
    const header = ws.getRow(4);
    columns.forEach((col, i) => {
      const cell = header.getCell(i + 1);
      cell.value = col.header;
      cell.font = { name: FONT, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = headerFill;
      cell.alignment = { vertical: 'middle', horizontal: col.align || 'left', wrapText: true };
      ws.getColumn(i + 1).width = col.width || 16;
    });
    header.height = 22;
    rows.forEach((row, r) => {
      const excelRow = ws.getRow(5 + r);
      row.forEach((value, i) => {
        const cell = excelRow.getCell(i + 1);
        cell.value = value;
        cell.font = { name: FONT, size: 11, color: { argb: `FF${C.ink}` } };
        cell.alignment = { horizontal: columns[i].align || 'left', vertical: 'middle' };
        if (columns[i].fmt && typeof value === 'number') cell.numFmt = columns[i].fmt;
        if (r % 2) cell.fill = zebra;
      });
    });
    ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4 + rows.length, column: columns.length } };
    return ws;
  };

  const k = s.kpi;
  sheet('Ringkasan', 'Ringkasan eksekutif', [
    { header: 'Indikator', width: 42 },
    { header: 'Periode ini', width: 18, align: 'right' },
    { header: 'Periode sebelumnya', width: 20, align: 'right' },
    { header: 'Perubahan', width: 18, align: 'right' },
  ], [
    ['Sesi percakapan', k.sessions, k.prev.sessions, k.change.sessions == null ? '-' : PCT(k.change.sessions, 0)],
    ['Pesan dari pengguna', k.userMessages, '-', '-'],
    ['Rata-rata pesan per sesi', Number(k.avgMessages.toFixed(1)), '-', '-'],
    ['Kasus diteruskan ke pendamping', k.cases, k.prev.cases, k.change.cases == null ? '-' : PCT(k.change.cases, 0)],
    ['Tingkat handoff (%)', Number(k.handoffRate.toFixed(1)), '-', '-'],
    ['Sesi risiko tinggi atau krisis', k.highRisk, k.prev.highRisk, k.change.highRisk == null ? '-' : PCT(k.change.highRisk, 0)],
    ['Porsi risiko tinggi atau krisis (%)', Number(k.highRiskShare.toFixed(1)), Number(k.prev.highRiskShare.toFixed(1)), '-'],
    ['Sesi krisis', k.crisis, '-', '-'],
    ['Kasus selesai pada periode ini', k.closedInRange, '-', '-'],
    ['Median waktu penyelesaian', HOURS(k.medianResolutionHours), '-', '-'],
    ['Kasus terbuka saat ini', k.openNow, '-', '-'],
    ['Kasus diproses saat ini', k.inProgressNow, '-', '-'],
  ]);
  const notesWs = wb.getWorksheet('Ringkasan');
  const start = 5 + 12 + 2;
  notesWs.getCell(start, 1).value = 'Poin utama';
  notesWs.getCell(start, 1).font = { name: FONT, bold: true, size: 12, color: { argb: `FF${C.deep}` } };
  s.notes.forEach((n, i) => {
    notesWs.mergeCells(start + 1 + i, 1, start + 1 + i, 4);
    notesWs.getCell(start + 1 + i, 1).value = `• ${n}`;
    notesWs.getCell(start + 1 + i, 1).alignment = { wrapText: true };
  });
  notesWs.getCell(start + 2 + s.notes.length, 1).value = `Dibuat otomatis pada ${stamp(s.generatedAt)} WIB. Data agregat tanpa isi percakapan dan tanpa identitas.`;
  notesWs.getCell(start + 2 + s.notes.length, 1).font = { name: FONT, italic: true, size: 9, color: { argb: `FF${C.soft}` } };

  sheet('Tren', `Tren ${s.range.granularity === 'month' ? 'bulanan' : s.range.granularity === 'week' ? 'mingguan' : 'harian'}`, [
    { header: 'Periode', width: 18 },
    { header: 'Sesi', align: 'right' },
    { header: 'Kasus', align: 'right' },
    { header: 'Risiko tinggi/krisis', width: 20, align: 'right' },
  ], s.trend.map((t) => [t.label, t.sessions, t.cases, t.highRisk]));

  sheet('Jenis KBGO', 'Jenis KBGO', [
    { header: 'Jenis', width: 34 },
    { header: 'Sesi', align: 'right' },
    { header: 'Porsi (%)', align: 'right', fmt: '0.0' },
    { header: 'Kasus', align: 'right' },
    { header: 'Tingkat handoff (%)', width: 20, align: 'right', fmt: '0.0' },
    { header: 'Risiko tinggi/krisis', width: 20, align: 'right' },
  ], s.kbgoTypes.map((t) => [t.label, t.sessions, Number(t.share.toFixed(1)), t.cases, Number(t.handoffRate.toFixed(1)), t.highRisk]), { note: 'satu sesi bisa punya lebih dari satu jenis' });

  sheet('Tingkat Risiko', 'Tingkat risiko', [
    { header: 'Tingkat', width: 20 },
    { header: 'Sesi', align: 'right' },
    { header: 'Porsi (%)', align: 'right', fmt: '0.0' },
    { header: 'Kasus', align: 'right' },
    { header: 'Tingkat handoff (%)', width: 20, align: 'right', fmt: '0.0' },
  ], s.risk.map((r) => [r.label, r.sessions, Number(r.share.toFixed(1)), r.cases, Number(r.handoffRate.toFixed(1))]));

  sheet('Jenis x Risiko', 'Jenis KBGO menurut tingkat risiko (sesi)', [
    { header: 'Jenis', width: 34 },
    ...s.typeByRisk.risks.map((r) => ({ header: r.label, align: 'right' })),
  ], s.typeByRisk.rows.map((row) => [row.label, ...row.cells.map(mask)]), { note: `angka 1 sampai ${SMALL_CELL - 1} ditampilkan sebagai <${SMALL_CELL}` });

  sheet('Status Kasus', 'Status kasus (dibuat pada periode ini) dan umur kasus belum selesai (saat ini)', [
    { header: 'Kelompok', width: 30 },
    { header: 'Terbuka', align: 'right' },
    { header: 'Diproses', align: 'right' },
    { header: 'Selesai', align: 'right' },
  ], [
    ['Kasus periode ini', ...s.caseStatus.map((x) => x.count)],
    ...s.caseAging.map((a) => [`Umur ${a.label.toLowerCase()}`, a.open, a.inProgress, '-']),
  ]);

  if (s.resolutionByType.length) {
    sheet('Waktu Penyelesaian', 'Median waktu penyelesaian per jenis', [
      { header: 'Jenis', width: 34 },
      { header: 'Kasus selesai', align: 'right' },
      { header: 'Median', width: 18, align: 'right' },
    ], s.resolutionByType.map((r) => [r.label, r.closed, HOURS(r.medianHours)]));
  }

  sheet('Pola Waktu', 'Sesi menurut hari dan jam (WIB)', [
    { header: 'Hari', width: 10 },
    ...Array.from({ length: 24 }, (_, h) => ({ header: String(h).padStart(2, '0'), width: 5, align: 'right' })),
    { header: 'Total', width: 8, align: 'right' },
  ], s.heatmap.weekdays.map((d, i) => [d, ...s.heatmap.cells[i], s.heatmap.cells[i].reduce((a, b) => a + b, 0)]));

  sheet('Keterlibatan', 'Keterlibatan pengguna', [
    { header: 'Kelompok', width: 30 },
    { header: 'Sesi', align: 'right' },
  ], [
    ...s.engagement.map((e) => [`Pesan per sesi: ${e.label}`, e.sessions]),
    ...s.depth.map((d) => [`Kedalaman ${d.depth}: ${d.label}`, d.sessions]),
  ]);

  return wb.xlsx.writeBuffer();
}

// ---------------- PowerPoint ----------------

async function buildStatsPptx(s) {
  const p = new PptxGenJS();
  p.layout = 'LAYOUT_WIDE'; // 13.33 x 7.5 in
  p.author = SITE;
  p.company = SITE;
  p.title = `Executive Summary ${SITE} ${period(s)}`;
  p.theme = { headFontFace: FONT, bodyFontFace: FONT };

  p.defineSlideMaster({
    title: 'CONTENT',
    background: { color: C.cloud },
    objects: [
      { rect: { x: 0, y: 7.1, w: 13.33, h: 0.4, fill: { color: C.deep } } },
      { text: { text: `${SITE} · Executive Summary · ${period(s)} · data agregat tanpa identitas`, options: { x: 0.5, y: 7.12, w: 11, h: 0.36, fontFace: FONT, fontSize: 9, color: C.white, valign: 'middle', margin: 0 } } },
    ],
    slideNumber: { x: 12.3, y: 7.14, w: 0.6, h: 0.3, fontFace: FONT, fontSize: 9, color: C.white, align: 'right' },
  });

  const T = (slide, text, o) => slide.addText(text, { fontFace: FONT, color: C.ink, margin: 0, valign: 'top', ...o });
  const slide = (head, sub) => {
    const sl = p.addSlide({ masterName: 'CONTENT' });
    sl.addShape(p.ShapeType.roundRect, { x: 0.5, y: 0.45, w: 0.12, h: 0.6, fill: { color: C.lilac }, line: { color: C.lilac, width: 0 }, rectRadius: 0.05 });
    T(sl, head, { x: 0.8, y: 0.38, w: 12, h: 0.5, fontSize: 26, bold: true, color: C.deep, valign: 'middle' });
    if (sub) T(sl, sub, { x: 0.8, y: 0.88, w: 12, h: 0.3, fontSize: 12, color: C.violet, valign: 'middle' });
    return sl;
  };
  const card = (sl, x, y, w, h, value, label, hint, hintColor = C.soft) => {
    sl.addShape(p.ShapeType.roundRect, { x, y, w, h, fill: { color: C.white }, line: { color: C.line, width: 0.75 }, rectRadius: 0.1 });
    T(sl, label.toUpperCase(), { x: x + 0.2, y: y + 0.15, w: w - 0.4, h: 0.25, fontSize: 9, bold: true, color: C.soft, charSpacing: 1 });
    T(sl, value, { x: x + 0.2, y: y + 0.42, w: w - 0.4, h: 0.5, fontSize: 24, bold: true, color: C.deep, fit: 'shrink' });
    if (hint) T(sl, hint, { x: x + 0.2, y: y + h - 0.38, w: w - 0.4, h: 0.25, fontSize: 9.5, color: hintColor });
  };
  const deltaColor = (v, goodWhenDown = false) => (v == null ? C.soft : (v >= 0) !== goodWhenDown ? C.green : C.red);
  const tbl = (sl, cols, rows, o) => {
    const head = cols.map((t, i) => ({ text: t, options: { bold: true, color: C.white, fill: { color: C.brand }, align: o.align?.[i] || 'left' } }));
    const body = rows.map((row, r) => row.map((t, i) => ({ text: String(t), options: { align: o.align?.[i] || 'left', fill: { color: r % 2 ? C.light : C.white } } })));
    sl.addTable([head, ...body], { x: o.x, y: o.y, w: o.w, colW: o.colW, fontFace: FONT, fontSize: o.fontSize || 10, color: C.ink, valign: 'middle', rowH: 0.3, border: { type: 'solid', color: C.line, pt: 0.5 }, margin: [0.03, 0.08, 0.03, 0.08] });
  };
  const empty = (sl, x, y, w, text = 'Belum ada data pada periode ini.') => T(sl, text, { x, y, w, h: 0.4, fontSize: 13, color: C.soft, italic: true });
  const barH = (sl, rows, o) => {
    if (!rows.length || rows.every((r) => !r.value)) return empty(sl, o.x, o.y + 0.4, o.w);
    const data = [...rows].reverse();
    return sl.addChart(p.ChartType.bar, [{ name: o.title || 'Nilai', labels: data.map((r) => r.label), values: data.map((r) => r.value) }], {
      x: o.x, y: o.y, w: o.w, h: o.h, barDir: 'bar', chartColors: o.colors || [o.color || C.violet], barGapWidthPct: 55,
      showValue: true, dataLabelFormatCode: o.fmt || '#,##0', dataLabelFontSize: 10, dataLabelColor: C.ink, dataLabelPosition: 'outEnd',
      catAxisLabelFontSize: 10, catAxisLabelColor: C.ink, catAxisLabelFontFace: FONT, valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
      showTitle: Boolean(o.title), title: o.title, titleFontSize: 12, titleColor: C.deep, titleFontFace: FONT, showLegend: false,
    });
  };
  const k = s.kpi;

  // 1. Cover
  {
    const sl = p.addSlide();
    sl.background = { color: C.deep };
    sl.addShape(p.ShapeType.rect, { x: 0, y: 0, w: 0.25, h: 7.5, fill: { color: C.lilac }, line: { color: C.lilac, width: 0 } });
    sl.addShape(p.ShapeType.ellipse, { x: 9.3, y: -1.6, w: 5.6, h: 5.6, fill: { color: C.brand, transparency: 40 }, line: { color: C.brand, width: 0 } });
    sl.addShape(p.ShapeType.ellipse, { x: 10.6, y: 4.6, w: 3.6, h: 3.6, fill: { color: C.violet, transparency: 55 }, line: { color: C.violet, width: 0 } });
    T(sl, `${SITE.toUpperCase()} · PENDAMPINGAN KBGO`, { x: 0.9, y: 1.4, w: 11, h: 0.35, fontSize: 13, bold: true, color: C.pale, charSpacing: 3 });
    T(sl, 'Executive Summary', { x: 0.9, y: 2.0, w: 11, h: 0.9, fontSize: 44, bold: true, color: C.white });
    T(sl, `Statistik layanan pendamping awal ${AI}`, { x: 0.9, y: 2.9, w: 11, h: 0.6, fontSize: 24, color: 'E6D2FB' });
    T(sl, period(s), { x: 0.9, y: 3.8, w: 11, h: 0.5, fontSize: 22, bold: true, color: C.white });
    T(sl, [
      { text: `${ID(k.sessions)} sesi percakapan · ${ID(k.cases)} kasus diteruskan`, options: { bold: true, color: C.white, breakLine: true } },
      { text: `${PCT(k.highRiskShare, 0)} sesi risiko tinggi atau krisis · handoff ${PCT(k.handoffRate)}`, options: { color: 'E6D2FB' } },
    ], { x: 0.9, y: 4.9, w: 11, h: 0.9, fontSize: 16 });
    T(sl, `Dibuat otomatis pada ${stamp(s.generatedAt)} WIB · data agregat, tanpa isi percakapan dan identitas`, { x: 0.9, y: 6.7, w: 11, h: 0.3, fontSize: 10, italic: true, color: 'C9B6E0' });
  }

  // 2. Executive summary
  {
    const sl = slide('Ringkasan eksekutif', `${s.range.days} hari · dibanding ${s.range.days} hari sebelumnya`);
    const cards = [
      [ID(k.sessions), 'Sesi percakapan', DELTA(k.change.sessions), deltaColor(k.change.sessions)],
      [ID(k.cases), 'Kasus diteruskan', DELTA(k.change.cases), deltaColor(k.change.cases)],
      [PCT(k.handoffRate), 'Tingkat handoff', 'kasus dibanding sesi'],
      [PCT(k.highRiskShare, 0), 'Risiko tinggi/krisis', `${ID(k.highRisk)} sesi · ${ID(k.crisis)} krisis`],
      [ID(k.avgMessages, 1), 'Pesan per sesi', `${ID(k.userMessages)} pesan pengguna`],
      [ID(k.backlogNow), 'Kasus belum selesai', `${ID(k.openNow)} terbuka · ${ID(k.inProgressNow)} diproses`],
      [ID(k.closedInRange), 'Kasus selesai', 'pada periode ini'],
      [HOURS(k.medianResolutionHours), 'Median penyelesaian', 'dari dibuat sampai selesai'],
    ];
    cards.forEach(([v, l, h, c], i) => card(sl, 0.5 + (i % 4) * 3.1, 1.4 + Math.floor(i / 4) * 1.45, 2.95, 1.3, v, l, h, c));
    sl.addShape(p.ShapeType.roundRect, { x: 0.5, y: 4.4, w: 12.33, h: 2.5, fill: { color: C.deep }, line: { color: C.deep, width: 0 }, rectRadius: 0.1 });
    T(sl, 'Poin utama', { x: 0.8, y: 4.55, w: 11, h: 0.35, fontSize: 14, bold: true, color: C.pale });
    T(sl, s.notes.slice(0, 6).map((n) => ({ text: n, options: { bullet: true, breakLine: true } })), { x: 0.8, y: 4.95, w: 11.8, h: 1.85, fontSize: 12.5, color: C.white, paraSpaceAfter: 4, fit: 'shrink' });
  }

  // 3. Trend
  {
    const gran = s.range.granularity === 'month' ? 'bulanan' : s.range.granularity === 'week' ? 'mingguan' : 'harian';
    const sl = slide(`Tren ${gran}`, 'Sesi percakapan dan kasus yang diteruskan ke pendamping');
    const pts = s.trend;
    if (pts.some((x) => x.sessions || x.cases)) {
      sl.addChart(p.ChartType.line, [
        { name: 'Sesi', labels: pts.map((x) => x.label), values: pts.map((x) => x.sessions) },
        { name: 'Risiko tinggi/krisis', labels: pts.map((x) => x.label), values: pts.map((x) => x.highRisk) },
      ], {
        x: 0.5, y: 1.35, w: 8.4, h: 2.9, chartColors: [C.violet, C.amber], lineSize: 2, lineDataSymbolSize: 6,
        showLegend: true, legendPos: 't', legendFontSize: 10, legendFontFace: FONT,
        valAxisLabelFontSize: 9, catAxisLabelFontSize: pts.length > 20 ? 7 : 9, valGridLine: { color: 'ECE8F2', size: 0.5 }, catGridLine: { style: 'none' },
        showTitle: true, title: 'Sesi percakapan', titleFontSize: 12, titleColor: C.deep, titleFontFace: FONT,
      });
      sl.addChart(p.ChartType.bar, [{ name: 'Kasus', labels: pts.map((x) => x.label), values: pts.map((x) => x.cases) }], {
        x: 0.5, y: 4.3, w: 8.4, h: 2.65, barDir: 'col', chartColors: [C.brand], barGapWidthPct: 45,
        valAxisLabelFontSize: 9, catAxisLabelFontSize: pts.length > 20 ? 7 : 9, valGridLine: { color: 'ECE8F2', size: 0.5 }, catGridLine: { style: 'none' },
        showLegend: false, showTitle: true, title: 'Kasus diteruskan', titleFontSize: 12, titleColor: C.deep, titleFontFace: FONT,
      });
    } else empty(sl, 0.5, 1.6, 8.4);
    tbl(sl, ['Indikator', 'Periode ini', 'Sebelumnya'], [
      ['Sesi', ID(k.sessions), ID(k.prev.sessions)],
      ['Kasus', ID(k.cases), ID(k.prev.cases)],
      ['Risiko tinggi/krisis', ID(k.highRisk), ID(k.prev.highRisk)],
      ['Porsi risiko tinggi', PCT(k.highRiskShare, 0), PCT(k.prev.highRiskShare, 0)],
    ], { x: 9.2, y: 1.5, w: 3.65, colW: [1.55, 1.05, 1.05], align: ['left', 'right', 'right'], fontSize: 10 });
  }

  // 4. KBGO types
  {
    const sl = slide('Jenis KBGO yang dilaporkan', 'Satu sesi bisa teridentifikasi lebih dari satu jenis');
    const types = s.kbgoTypes.filter((t) => t.sessions || t.cases);
    barH(sl, types.map((t) => ({ label: t.label, value: t.sessions })), { x: 0.5, y: 1.3, w: 6.6, h: 5.6, title: 'Jumlah sesi per jenis' });
    if (types.length) {
      tbl(sl, ['Jenis', 'Porsi', 'Kasus', 'Handoff', 'Risiko tinggi'], types.map((t) => [t.label, PCT(t.share, 0), mask(t.cases), PCT(t.handoffRate, 0), mask(t.highRisk)]), {
        x: 7.4, y: 1.45, w: 5.45, colW: [2.15, 0.75, 0.75, 0.9, 0.9], align: ['left', 'right', 'right', 'right', 'right'], fontSize: 9.5,
      });
      T(sl, `Angka 1 sampai ${SMALL_CELL - 1} ditampilkan sebagai <${SMALL_CELL} untuk menjaga kerahasiaan.`, { x: 7.4, y: 6.55, w: 5.45, h: 0.3, fontSize: 9, italic: true, color: C.soft });
    }
  }

  // 5. Risk
  {
    const sl = slide('Tingkat risiko dan eskalasi', 'Risiko tertinggi yang tercatat dalam setiap sesi');
    const risks = s.risk.filter((r) => r.sessions || r.cases);
    if (risks.length) {
      sl.addChart(p.ChartType.doughnut, [{ name: 'Risiko', labels: risks.map((r) => r.label), values: risks.map((r) => r.sessions) }], {
        x: 0.4, y: 1.3, w: 4.8, h: 4.2, holeSize: 58, chartColors: risks.map((r) => RISK_COLORS[r.key]), showLegend: true, legendPos: 'b', legendFontSize: 10, legendFontFace: FONT,
        showPercent: true, showValue: false, dataLabelColor: C.white, dataLabelFontSize: 10, showTitle: true, title: 'Sebaran sesi', titleFontSize: 12, titleColor: C.deep, titleFontFace: FONT,
      });
    } else empty(sl, 0.5, 1.6, 4.6);
    barH(sl, s.risk.filter((r) => r.key !== 'belum').map((r) => ({ label: r.label, value: Number(r.handoffRate.toFixed(1)) })), { x: 5.5, y: 1.3, w: 7.3, h: 2.6, title: 'Tingkat handoff per risiko (%)', fmt: '0.0', color: C.brand });
    tbl(sl, ['Tingkat', 'Sesi', 'Porsi', 'Kasus', 'Handoff'], s.risk.map((r) => [r.label, ID(r.sessions), PCT(r.share, 0), ID(r.cases), PCT(r.handoffRate, 0)]), {
      x: 5.5, y: 4.15, w: 7.33, colW: [2.33, 1.25, 1.25, 1.25, 1.25], align: ['left', 'right', 'right', 'right', 'right'], fontSize: 10,
    });
  }

  // 6. Type x risk
  {
    const sl = slide('Jenis KBGO menurut tingkat risiko', `Jumlah sesi · angka 1 sampai ${SMALL_CELL - 1} disamarkan`);
    if (s.typeByRisk.rows.length) {
      tbl(sl, ['Jenis', ...s.typeByRisk.risks.map((r) => r.label), 'Total'], s.typeByRisk.rows.map((row) => [row.label, ...row.cells.map(mask), mask(row.cells.reduce((a, b) => a + b, 0))]), {
        x: 0.5, y: 1.45, w: 12.33, colW: [4.33, 1.6, 1.6, 1.6, 1.6, 1.6], align: ['left', 'right', 'right', 'right', 'right', 'right'], fontSize: 11,
      });
    } else empty(sl, 0.5, 1.6, 12);
  }

  // 7. Time patterns
  {
    const sl = slide('Kapan pengguna datang', 'Sesi menurut jam dan hari (WIB), dasar untuk jadwal piket pendamping');
    const hours = Array.from({ length: 24 }, (_, h) => s.heatmap.cells.reduce((sum, row) => sum + row[h], 0));
    if (hours.some(Boolean)) {
      sl.addChart(p.ChartType.bar, [{ name: 'Sesi', labels: hours.map((_, h) => String(h).padStart(2, '0')), values: hours }], {
        x: 0.5, y: 1.35, w: 8.2, h: 5.5, barDir: 'col', chartColors: [C.violet], barGapWidthPct: 35,
        valAxisLabelFontSize: 9, catAxisLabelFontSize: 9, valGridLine: { color: 'ECE8F2', size: 0.5 }, catGridLine: { style: 'none' },
        showLegend: false, showTitle: true, title: 'Sesi per jam', titleFontSize: 12, titleColor: C.deep, titleFontFace: FONT,
      });
    } else empty(sl, 0.5, 1.6, 8);
    const days = s.heatmap.weekdays.map((d, i) => ({ label: d, value: s.heatmap.cells[i].reduce((a, b) => a + b, 0) }));
    barH(sl, days, { x: 8.9, y: 1.3, w: 3.95, h: 3.9, title: 'Sesi per hari', color: C.lilac });
    T(sl, [
      { text: 'Jam tersibuk: ', options: { bold: true } },
      { text: s.peakHour == null ? '-' : `${String(s.peakHour).padStart(2, '0')}.00 WIB`, options: { breakLine: true } },
      { text: 'Malam hari (22.00 sampai 06.00): ', options: { bold: true } },
      { text: PCT(s.nightShare, 0) },
    ], { x: 8.9, y: 5.4, w: 3.95, h: 1.0, fontSize: 12 });
  }

  // 8. Engagement
  {
    const sl = slide('Keterlibatan pengguna', 'Seberapa jauh percakapan berlangsung');
    barH(sl, s.engagement.map((e) => ({ label: e.label, value: e.sessions })), { x: 0.5, y: 1.3, w: 6.0, h: 5.6, title: 'Pesan pengguna per sesi' });
    barH(sl, s.depth.map((d) => ({ label: `${d.depth}. ${d.label}`, value: d.sessions })), { x: 6.8, y: 1.3, w: 6.0, h: 5.6, title: 'Kedalaman jawaban tertinggi', color: C.brand });
  }

  // 9. Cases
  {
    const sl = slide('Penanganan kasus', 'Status kasus periode ini dan umur kasus yang belum selesai saat laporan dibuat');
    const st = s.caseStatus.filter((x) => x.count);
    if (st.length) {
      sl.addChart(p.ChartType.doughnut, [{ name: 'Status', labels: st.map((x) => x.label), values: st.map((x) => x.count) }], {
        x: 0.4, y: 1.3, w: 4.6, h: 4.0, holeSize: 58, chartColors: st.map((x) => STATUS_COLORS[x.key]), showLegend: true, legendPos: 'b', legendFontSize: 10, legendFontFace: FONT,
        showValue: true, showPercent: false, dataLabelColor: C.white, dataLabelFontSize: 11, showTitle: true, title: 'Status kasus periode ini', titleFontSize: 12, titleColor: C.deep, titleFontFace: FONT,
      });
    } else empty(sl, 0.5, 1.6, 4.5, 'Tidak ada kasus baru pada periode ini.');
    const aging = s.caseAging.map((a) => ({ label: a.label, value: a.open + a.inProgress }));
    barH(sl, aging, { x: 5.3, y: 1.3, w: 7.5, h: 3.1, title: 'Umur kasus belum selesai', color: C.amber });
    if (s.resolutionByType.length) {
      tbl(sl, ['Jenis', 'Kasus selesai', 'Median penyelesaian'], [...s.resolutionByType].sort((a, b) => b.closed - a.closed).slice(0, 6).map((r) => [r.label, mask(r.closed), HOURS(r.medianHours)]), {
        x: 5.3, y: 4.55, w: 7.53, colW: [3.73, 1.6, 2.2], align: ['left', 'right', 'right'], fontSize: 9.5,
      });
    } else empty(sl, 5.3, 4.7, 7.5, 'Belum ada kasus yang selesai pada periode ini.');
    card(sl, 0.5, 5.5, 4.5, 1.35, ID(k.backlogNow), 'Kasus belum selesai', s.oldestOpenDays ? `tertua ${ID(s.oldestOpenDays, 0)} hari` : 'tidak ada antrean');
  }

  // 10. Notes on data
  {
    const sl = slide('Catatan data dan privasi');
    T(sl, [
      'Laporan ini hanya berisi angka agregat. Tidak ada isi percakapan, nama, atau identitas pengguna.',
      `Angka 1 sampai ${SMALL_CELL - 1} pada tabel silang disamarkan menjadi <${SMALL_CELL} agar kasus tidak bisa dikenali.`,
      `Jenis KBGO dan tingkat risiko adalah penilaian otomatis ${AI} selama percakapan, bukan penilaian hukum atau klinis.`,
      'Satu sesi bisa memiliki lebih dari satu jenis KBGO, sehingga jumlah per jenis bisa melebihi total sesi.',
      'Tingkat risiko sesi memakai risiko tertinggi yang tercatat selama sesi berlangsung.',
      'Waktu memakai zona WIB. Periode pembanding adalah rentang dengan panjang yang sama tepat sebelum periode laporan.',
    ].map((t) => ({ text: t, options: { bullet: true, breakLine: true } })), { x: 0.8, y: 1.5, w: 11.8, h: 5, fontSize: 15, paraSpaceAfter: 10 });
  }

  return p.write({ outputType: 'nodebuffer' });
}

module.exports = { buildStatsXlsx, buildStatsPptx, mask };
