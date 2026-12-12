import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { adminFetch, adminJson } from '../../services/adminApi';

/* ---------- palette (validated) ---------- */
const RISK_COLORS = { rendah: '#d4aaf7', sedang: '#b06fe0', tinggi: '#7a3fb8', krisis: '#3d1650', belum: '#c9c3d3' };
const STATUS_COLORS = { open: '#7a3fb8', in_progress: '#1f9e89', closed: '#d98a1c' };
const SERIES = { sessions: '#7a3fb8', cases: '#1f9e89', highRisk: '#d98a1c' };
const BAR = '#7a3fb8';

/* ---------- formatting ---------- */
const nf = new Intl.NumberFormat('id-ID');
const num = (n) => (n == null || Number.isNaN(n) ? '–' : nf.format(Math.round(n)));
const dec = (n, d = 1) => (n == null || Number.isNaN(n) ? '–' : n.toLocaleString('id-ID', { maximumFractionDigits: d, minimumFractionDigits: 0 }));
const pct = (n, d = 1) => (n == null || Number.isNaN(n) ? '–' : `${dec(n, d)}%`);
const hours = (h) => {
  if (h == null || Number.isNaN(h)) return '–';
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} menit`;
  if (h < 48) return `${dec(h, 1)} jam`;
  return `${dec(h / 24, 1)} hari`;
};
const pad = (n) => String(n).padStart(2, '0');
const isoLocal = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - (n - 1)); return isoLocal(d); };
const fmtDate = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
};

const PRESETS = [
  { key: 7, label: '7 hari' },
  { key: 30, label: '30 hari' },
  { key: 90, label: '90 hari' },
  { key: 365, label: '1 tahun' },
];

/* ---------- small building blocks ---------- */
function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.floor(e.contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

function Tip({ tip }) {
  if (!tip) return null;
  return (
    <div className="st-tip" style={{ left: tip.x, top: tip.y }} role="status">
      {tip.title && <div className="st-tip-title">{tip.title}</div>}
      {tip.rows.map((r) => (
        <div key={r.label} className="st-tip-row">
          {r.color && <i style={{ background: r.color }} />}
          <span>{r.label}</span>
          <b>{r.value}</b>
        </div>
      ))}
    </div>
  );
}

function Legend({ items }) {
  return (
    <div className="st-legend">
      {items.map((it) => (
        <span key={it.label}><i style={{ background: it.color }} />{it.label}</span>
      ))}
    </div>
  );
}

function Card({ title, sub, span = 6, table, children, action }) {
  const [showTable, setShowTable] = useState(false);
  return (
    <section className={`st-card span-${span}`}>
      <header className="st-card-head">
        <div>
          <h3>{title}</h3>
          {sub && <p>{sub}</p>}
        </div>
        <div className="st-card-actions">
          {action}
          {table && (
            <button type="button" className="st-link" onClick={() => setShowTable((v) => !v)}>
              {showTable ? 'Lihat grafik' : 'Lihat tabel'}
            </button>
          )}
        </div>
      </header>
      {showTable && table ? <DataTable {...table} /> : children}
    </section>
  );
}

function DataTable({ cols, rows, align }) {
  return (
    <div className="st-table-wrap">
      <table className="st-table">
        <thead>
          <tr>{cols.map((c, i) => <th key={c} style={{ textAlign: align?.[i] || (i ? 'right' : 'left') }}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            // eslint-disable-next-line react/no-array-index-key
            <tr key={ri}>{r.map((v, i) => <td key={i} style={{ textAlign: align?.[i] || (i ? 'right' : 'left') }}>{v}</td>)}</tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={cols.length} className="st-empty">Belum ada data.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function Empty({ children = 'Belum ada data pada periode ini.' }) {
  return <p className="st-empty">{children}</p>;
}

/* ---------- KPI tile ---------- */
function Kpi({ label, value, hint, change, goodWhenDown }) {
  let delta = null;
  if (change != null && Number.isFinite(change)) {
    const up = change > 0.05;
    const down = change < -0.05;
    const good = goodWhenDown ? down : up;
    const bad = goodWhenDown ? up : down;
    delta = (
      <span className={`st-delta ${good ? 'good' : ''} ${bad ? 'bad' : ''}`}>
        {up ? '▲' : down ? '▼' : '■'} {pct(Math.abs(change), 0)}
        <small> vs periode lalu</small>
      </span>
    );
  }
  return (
    <div className="st-kpi">
      <span className="st-kpi-label">{label}</span>
      <strong className="st-kpi-value">{value}</strong>
      {delta}
      {hint && <span className="st-kpi-hint">{hint}</span>}
    </div>
  );
}

/* ---------- line chart (one axis, counts) ---------- */
function niceScale(v) {
  const raw = Math.max(1, v / 4);
  const p = 10 ** Math.floor(Math.log10(raw));
  const n = raw / p;
  const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
  const max = Math.max(step, Math.ceil(v / step) * step);
  const ticks = [];
  for (let t = 0; t <= max + 1e-9; t += step) ticks.push(t);
  return { max, ticks };
}

function TrendChart({ data, series }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState(null);
  const h = 260;
  const m = { t: 14, r: 92, b: 30, l: 40 };
  const iw = w - m.l - m.r;
  const ih = h - m.t - m.b;
  const { max, ticks } = niceScale(Math.max(1, ...data.flatMap((d) => series.map((s) => d[s.key]))));
  const x = (i) => m.l + (data.length <= 1 ? iw / 2 : (i * iw) / (data.length - 1));
  const y = (v) => m.t + ih - (v / max) * ih;
  const step = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(iw / 70))));

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const i = Math.round(((px - m.l) / Math.max(1, iw)) * (data.length - 1));
    setHover(Math.min(data.length - 1, Math.max(0, i)));
  };

  // end labels, pushed apart so they never collide
  const ends = series.map((s) => ({ ...s, v: data[data.length - 1]?.[s.key] ?? 0 }))
    .map((s) => ({ ...s, y: y(s.v) }))
    .sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i += 1) if (ends[i].y - ends[i - 1].y < 14) ends[i].y = ends[i - 1].y + 14;

  if (!data.length) return <Empty />;
  const tip = hover != null ? {
    x: Math.min(w - 170, Math.max(0, x(hover) + 10)),
    y: 8,
    title: data[hover].label,
    rows: series.map((s) => ({ label: s.label, value: num(data[hover][s.key]), color: s.color })),
  } : null;

  return (
    <div className="st-chart" ref={ref}>
      <svg width={w} height={h} onMouseMove={onMove} onMouseLeave={() => setHover(null)} role="img" aria-label="Grafik tren">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={m.l} x2={m.l + iw} y1={y(t)} y2={y(t)} className="st-grid" />
            <text x={m.l - 8} y={y(t) + 4} className="st-axis" textAnchor="end">{num(t)}</text>
          </g>
        ))}
        {data.map((d, i) => (i % step === 0 || i === data.length - 1) && (
          <text key={d.key} x={x(i)} y={h - 8} className="st-axis" textAnchor="middle">{d.label}</text>
        ))}
        {series.map((s) => (
          <path
            key={s.key}
            d={data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d[s.key]).toFixed(1)}`).join('')}
            fill="none"
            stroke={s.color}
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ))}
        {ends.map((s) => (
          <text key={s.key} x={m.l + iw + 8} y={s.y + 4} className="st-endlabel">{s.label} {num(s.v)}</text>
        ))}
        {hover != null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={m.t} y2={m.t + ih} className="st-cross" />
            {series.map((s) => (
              <circle key={s.key} cx={x(hover)} cy={y(data[hover][s.key])} r="4.5" fill={s.color} stroke="#fff" strokeWidth="2" />
            ))}
          </g>
        )}
      </svg>
      <Tip tip={tip} />
    </div>
  );
}

/* ---------- horizontal bars ---------- */
function HBars({ items, valueKey = 'value', color = BAR, colorOf, format = num, extra, labelWidth = 170 }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState(null);
  if (!items.length || items.every((d) => !d[valueKey])) return <Empty />;
  const lw = Math.min(labelWidth, Math.floor(w * 0.42));
  const rowH = 30;
  const h = items.length * rowH + 6;
  const max = Math.max(1, ...items.map((d) => d[valueKey]));
  const vw = 64;
  const iw = Math.max(40, w - lw - vw - 8);
  const tip = hover != null ? {
    x: Math.min(w - 190, lw + 10),
    y: hover * rowH + rowH,
    title: items[hover].label,
    rows: [{ label: 'Jumlah', value: format(items[hover][valueKey]) }, ...(extra ? extra(items[hover]) : [])],
  } : null;
  return (
    <div className="st-chart" ref={ref}>
      <svg width={w} height={h} role="img" aria-label="Diagram batang">
        {items.map((d, i) => {
          const bw = Math.max(d[valueKey] ? 3 : 0, (d[valueKey] / max) * iw);
          const yy = i * rowH + 4;
          return (
            <g key={d.key || d.label} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} className="st-hit">
              <rect x="0" y={yy - 3} width={w} height={rowH} fill="transparent" />
              <text x={lw - 10} y={yy + 15} textAnchor="end" className="st-catlabel">
                {d.label.length > Math.floor((lw - 12) / 6.6) ? `${d.label.slice(0, Math.floor((lw - 12) / 6.6) - 1)}…` : d.label}
                <title>{d.label}</title>
              </text>
              <rect x={lw} y={yy + 2} width={bw} height={rowH - 12} rx="4" fill={colorOf ? colorOf(d) : color} opacity={hover == null || hover === i ? 1 : 0.55} />
              <text x={lw + bw + 8} y={yy + 15} className="st-val">{format(d[valueKey])}</text>
            </g>
          );
        })}
      </svg>
      <Tip tip={tip} />
    </div>
  );
}

/* ---------- vertical columns (hours, weekdays) ---------- */
function Columns({ items, color = BAR, highlight, height = 180 }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState(null);
  if (!items.length || items.every((d) => !d.value)) return <Empty />;
  const m = { t: 10, b: 24, l: 4, r: 4 };
  const ih = height - m.t - m.b;
  const iw = w - m.l - m.r;
  const slot = iw / items.length;
  const bw = Math.max(3, slot - 2);
  const max = Math.max(1, ...items.map((d) => d.value));
  const every = slot < 18 ? 3 : 1;
  const tip = hover != null ? {
    x: Math.min(w - 150, Math.max(0, m.l + hover * slot - 40)),
    y: 0,
    title: items[hover].title || items[hover].label,
    rows: [{ label: 'Sesi', value: num(items[hover].value) }],
  } : null;
  return (
    <div className="st-chart" ref={ref}>
      <svg width={w} height={height} role="img" aria-label="Diagram kolom">
        <line x1={m.l} x2={m.l + iw} y1={m.t + ih} y2={m.t + ih} className="st-grid" />
        {items.map((d, i) => {
          const bh = (d.value / max) * ih;
          const xx = m.l + i * slot + (slot - bw) / 2;
          return (
            <g key={d.label} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} className="st-hit">
              <rect x={m.l + i * slot} y={m.t} width={slot} height={ih} fill="transparent" />
              <path
                d={bh > 0 ? `M${xx},${m.t + ih} v${-Math.max(0, bh - 4)} q0,-4 4,-4 h${Math.max(0, bw - 8)} q4,0 4,4 v${Math.max(0, bh - 4)} z` : ''}
                fill={highlight && highlight(d, i) ? '#3d1650' : color}
                opacity={hover == null || hover === i ? 1 : 0.55}
              />
              {i % every === 0 && <text x={xx + bw / 2} y={height - 6} textAnchor="middle" className="st-axis">{d.label}</text>}
            </g>
          );
        })}
      </svg>
      <Tip tip={tip} />
    </div>
  );
}

/* ---------- 100% stacked single bar with labels ---------- */
function ShareBar({ items, colorOf }) {
  const total = items.reduce((s, d) => s + d.value, 0);
  const [hover, setHover] = useState(null);
  if (!total) return <Empty />;
  return (
    <div className="st-sharebar-wrap">
      <div className="st-sharebar">
        {items.filter((d) => d.value > 0).map((d) => (
          <div
            key={d.key}
            style={{ flex: d.value, background: colorOf(d) }}
            onMouseEnter={() => setHover(d.key)}
            onMouseLeave={() => setHover(null)}
            title={`${d.label}: ${num(d.value)} (${pct((d.value / total) * 100, 0)})`}
            className={hover && hover !== d.key ? 'dim' : ''}
          />
        ))}
      </div>
      <div className="st-sharelegend">
        {items.map((d) => (
          <div key={d.key} className={hover === d.key ? 'on' : ''}>
            <i style={{ background: colorOf(d) }} />
            <span>{d.label}</span>
            <b>{num(d.value)}</b>
            <small>{pct((d.value / total) * 100, 0)}</small>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- matrix heatmap (type × risk) ---------- */
function shade(v, max) {
  if (!v) return { background: '#f6f3fa', color: '#9a8fa8' };
  const t = Math.sqrt(v / Math.max(1, max));
  const steps = ['#f1e7fd', '#e6d2fb', '#d4aaf7', '#b06fe0', '#9a5ad6', '#7a3fb8', '#5e2a86', '#3d1650'];
  const idx = Math.min(steps.length - 1, Math.floor(t * (steps.length - 0.01)));
  return { background: steps[idx], color: idx >= 4 ? '#fff' : '#2a1a35' };
}

function Matrix({ rows, cols, rowTotal = true }) {
  const max = Math.max(1, ...rows.flatMap((r) => r.cells));
  if (!rows.length) return <Empty />;
  return (
    <div className="st-table-wrap">
      <table className="st-matrix">
        <thead>
          <tr>
            <th />
            {cols.map((c) => <th key={c}>{c}</th>)}
            {rowTotal && <th>Total</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              {r.cells.map((v, i) => (
                // eslint-disable-next-line react/no-array-index-key
                <td key={i} style={shade(v, max)} title={`${r.label} · ${cols[i]}: ${num(v)}`}>{num(v)}</td>
              ))}
              {rowTotal && <td className="st-total">{num(r.cells.reduce((s, v) => s + v, 0))}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- weekday × hour heatmap ---------- */
function HourHeatmap({ heatmap }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, heatmap?.max || 0, ...(heatmap?.cells || []).flat());
  if (!heatmap?.cells?.length) return <Empty />;
  return (
    <div className="st-heat-wrap">
      <div className="st-heat">
        <span />
        {Array.from({ length: 24 }, (_, hIdx) => <span key={hIdx} className="st-heat-h">{hIdx % 3 === 0 ? pad(hIdx) : ''}</span>)}
        {heatmap.cells.map((row, d) => (
          <FragmentRow key={heatmap.weekdays[d]} day={heatmap.weekdays[d]} row={row} max={max} d={d} setHover={setHover} />
        ))}
      </div>
      <div className="st-heat-foot">
        <span className="st-heat-info">
          {hover ? `${hover.day}, ${pad(hover.h)}.00 sampai ${pad((hover.h + 1) % 24)}.00 WIB: ${num(hover.v)} sesi` : 'Arahkan kursor ke kotak untuk melihat jumlah sesi.'}
        </span>
        <span className="st-heat-scale">Sedikit<i /><i /><i /><i /><i />Banyak</span>
      </div>
    </div>
  );
}

function FragmentRow({ day, row, max, d, setHover }) {
  return (
    <>
      <span className="st-heat-d">{day}</span>
      {row.map((v, hIdx) => (
        // eslint-disable-next-line react/no-array-index-key
        <span
          key={`${d}-${hIdx}`}
          className="st-heat-c"
          style={{ background: shade(v, max).background }}
          onMouseEnter={() => setHover({ day, h: hIdx, v })}
          onMouseLeave={() => setHover(null)}
        />
      ))}
    </>
  );
}

/* ---------- stacked horizontal bars (aging) ---------- */
function StackBars({ items, parts }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState(null);
  const totals = items.map((d) => parts.reduce((s, p) => s + (d[p.key] || 0), 0));
  if (!totals.some(Boolean)) return <Empty>Tidak ada kasus yang belum selesai.</Empty>;
  const lw = Math.min(140, Math.floor(w * 0.38));
  const rowH = 32;
  const max = Math.max(1, ...totals);
  const iw = Math.max(40, w - lw - 50);
  const tip = hover != null ? {
    x: Math.min(w - 170, lw + 10), y: hover * rowH + rowH,
    title: items[hover].label,
    rows: parts.map((p) => ({ label: p.label, value: num(items[hover][p.key]), color: p.color })),
  } : null;
  return (
    <div className="st-chart" ref={ref}>
      <svg width={w} height={items.length * rowH + 4} role="img" aria-label="Umur kasus">
        {items.map((d, i) => {
          let xx = lw;
          const yy = i * rowH + 4;
          return (
            <g key={d.label} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} className="st-hit">
              <rect x="0" y={yy - 3} width={w} height={rowH} fill="transparent" />
              <text x={lw - 10} y={yy + 16} textAnchor="end" className="st-catlabel">{d.label}</text>
              {parts.map((p) => {
                const bw = ((d[p.key] || 0) / max) * iw;
                const el = bw > 0 ? <rect key={p.key} x={xx} y={yy + 3} width={Math.max(0, bw - 2)} height={rowH - 12} rx="3" fill={p.color} /> : null;
                xx += bw;
                return el;
              })}
              <text x={xx + 6} y={yy + 16} className="st-val">{num(totals[i])}</text>
            </g>
          );
        })}
      </svg>
      <Tip tip={tip} />
    </div>
  );
}

/* ---------- main ---------- */
export default function StatsTab() {
  const [preset, setPreset] = useState(30);
  const [from, setFrom] = useState(daysAgo(30));
  const [to, setTo] = useState(isoLocal(new Date()));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState('');

  const load = useCallback(async (f, t) => {
    setLoading(true);
    setError('');
    try {
      const res = await adminJson(`/api/admin/stats?from=${f}&to=${t}`);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(from, to); }, [from, to, load]);

  const pickPreset = (n) => {
    setPreset(n);
    setFrom(daysAgo(n));
    setTo(isoLocal(new Date()));
  };

  const doExport = async (kind) => {
    setExporting(kind);
    setError('');
    try {
      const res = await adminFetch(`/api/admin/stats/export.${kind}?from=${from}&to=${to}`);
      if (!res.ok) throw new Error('Gagal membuat file ekspor');
      const blob = await res.blob();
      const cd = res.headers.get('Content-Disposition') || '';
      const name = (cd.match(/filename="?([^";]+)"?/) || [])[1]
        || (kind === 'xlsx' ? `statistik-berani-bicara-${from}-sd-${to}.xlsx` : `executive-summary-berani-bicara-${from}-sd-${to}.pptx`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setExporting('');
    }
  };

  const k = data?.kpi;
  const series = useMemo(() => ([
    { key: 'sessions', label: 'Sesi', color: SERIES.sessions },
    { key: 'cases', label: 'Kasus', color: SERIES.cases },
    { key: 'highRisk', label: 'Risiko tinggi', color: SERIES.highRisk },
  ]), []);

  const hourItems = useMemo(() => {
    if (!data?.heatmap?.cells) return [];
    return Array.from({ length: 24 }, (_, hIdx) => ({
      label: pad(hIdx),
      title: `${pad(hIdx)}.00 sampai ${pad((hIdx + 1) % 24)}.00 WIB`,
      value: data.heatmap.cells.reduce((s, row) => s + (row[hIdx] || 0), 0),
    }));
  }, [data]);

  const dayItems = useMemo(() => {
    if (!data?.heatmap?.cells) return [];
    return data.heatmap.weekdays.map((d, i) => ({ label: d, value: data.heatmap.cells[i].reduce((s, v) => s + v, 0) }));
  }, [data]);

  const riskItems = (data?.risk || []).map((r) => ({ ...r, value: r.sessions }));
  const statusItems = (data?.caseStatus || []).map((s) => ({ ...s, value: s.count }));
  const gran = { day: 'harian', week: 'mingguan', month: 'bulanan' }[data?.range?.granularity] || '';

  return (
    <div className="stats">
      <div className="st-toolbar">
        <div className="st-presets" role="group" aria-label="Rentang waktu">
          {PRESETS.map((p) => (
            <button key={p.key} type="button" className={preset === p.key ? 'on' : ''} onClick={() => pickPreset(p.key)}>{p.label}</button>
          ))}
        </div>
        <div className="st-dates">
          <label>
            <span>Dari</span>
            <input type="date" value={from} max={to} onChange={(e) => { setPreset(null); setFrom(e.target.value); }} />
          </label>
          <label>
            <span>Sampai</span>
            <input type="date" value={to} min={from} onChange={(e) => { setPreset(null); setTo(e.target.value); }} />
          </label>
        </div>
        <div className="st-export">
          <button type="button" onClick={() => doExport('xlsx')} disabled={!!exporting || loading}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v16H4z M4 9h16 M4 14h16 M10 4v16" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
            {exporting === 'xlsx' ? 'Menyiapkan…' : 'Ekspor Excel'}
          </button>
          <button type="button" className="primary" onClick={() => doExport('pptx')} disabled={!!exporting || loading}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h18v12H3z M8 20h8 M12 16v4 M7 12l3-3 3 2 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
            {exporting === 'pptx' ? 'Menyiapkan…' : 'Executive summary (PPT)'}
          </button>
        </div>
      </div>

      {error && <p className="st-error">{error}</p>}
      {data?.range && (
        <p className="st-range">
          Periode {fmtDate(data.range.from)} sampai {fmtDate(data.range.to)} ({data.range.days} hari), dibandingkan dengan {data.range.days} hari sebelumnya.
          {loading && ' Memuat…'}
        </p>
      )}
      {!data && loading && <p className="st-range">Memuat statistik…</p>}

      {data && k && (
        <div className={`st-grid-wrap ${loading ? 'loading' : ''}`}>
          <div className="st-kpis">
            <Kpi label="Sesi percakapan" value={num(k.sessions)} change={k.change?.sessions} hint={`${dec(k.avgMessages, 1)} pesan per sesi`} />
            <Kpi label="Kasus handoff" value={num(k.cases)} change={k.change?.cases} hint="diteruskan ke pendamping" />
            <Kpi label="Tingkat handoff" value={pct(k.handoffRate)} hint="kasus dibagi sesi" />
            <Kpi label="Risiko tinggi atau krisis" value={num(k.highRisk)} change={k.change?.highRisk} goodWhenDown hint={`${pct(k.highRiskShare)} dari sesi`} />
            <Kpi label="Sesi krisis" value={num(k.crisis)} hint="butuh respons segera" />
            <Kpi label="Kasus belum selesai" value={num(k.backlogNow)} hint={`${num(k.openNow)} terbuka, ${num(k.inProgressNow)} diproses`} />
            <Kpi label="Selesai pada periode ini" value={num(k.closedInRange)} hint="kasus ditutup" />
            <Kpi label="Median penyelesaian" value={hours(k.medianResolutionHours)} hint="dari dibuat sampai selesai" />
          </div>

          {data.notes?.length > 0 && (
            <section className="st-card span-12 st-notes">
              <header className="st-card-head"><div><h3>Poin utama</h3><p>Ringkasan otomatis dari data periode ini</p></div></header>
              <ul>{data.notes.map((n) => <li key={n}>{n}</li>)}</ul>
            </section>
          )}

          <div className="st-cards">
            <Card
              span={12}
              title="Tren percakapan, kasus, dan risiko"
              sub={`Agregasi ${gran}, jumlah sesi per titik waktu`}
              table={{
                cols: ['Periode', 'Sesi', 'Kasus', 'Risiko tinggi'],
                rows: data.trend.map((d) => [d.label, num(d.sessions), num(d.cases), num(d.highRisk)]),
              }}
            >
              <Legend items={series.map((s) => ({ label: s.label, color: s.color }))} />
              <TrendChart data={data.trend} series={series} />
            </Card>

            <Card
              span={7}
              title="Jenis KBGO"
              sub="Sesi menurut jenis kekerasan yang teridentifikasi"
              table={{
                cols: ['Jenis', 'Sesi', 'Porsi', 'Kasus', 'Handoff', 'Risiko tinggi', 'Perubahan'],
                rows: data.kbgoTypes.map((t) => [t.label, num(t.sessions), pct(t.share, 0), num(t.cases), pct(t.handoffRate, 0), num(t.highRisk), t.change == null ? '–' : `${t.change > 0 ? '+' : ''}${dec(t.change, 0)}%`]),
              }}
            >
              <HBars
                items={data.kbgoTypes.map((t) => ({ ...t, value: t.sessions }))}
                extra={(t) => [
                  { label: 'Porsi', value: pct(t.share, 0) },
                  { label: 'Kasus', value: num(t.cases) },
                  { label: 'Tingkat handoff', value: pct(t.handoffRate, 0) },
                  { label: 'Risiko tinggi', value: num(t.highRisk) },
                ]}
              />
            </Card>

            <Card
              span={5}
              title="Tingkat risiko"
              sub="Risiko tertinggi yang terdeteksi per sesi"
              table={{
                cols: ['Risiko', 'Sesi', 'Porsi', 'Kasus', 'Handoff'],
                rows: data.risk.map((r) => [r.label, num(r.sessions), pct(r.share, 0), num(r.cases), pct(r.handoffRate, 0)]),
              }}
            >
              <ShareBar items={riskItems} colorOf={(d) => RISK_COLORS[d.key] || '#c9c3d3'} />
              <h4 className="st-subhead">Tingkat handoff per risiko</h4>
              <HBars
                items={data.risk.filter((r) => r.key !== 'belum').map((r) => ({ ...r, value: r.handoffRate }))}
                colorOf={(d) => RISK_COLORS[d.key]}
                format={(v) => pct(v, 0)}
                labelWidth={90}
                extra={(r) => [{ label: 'Kasus', value: num(r.cases) }, { label: 'Sesi', value: num(r.sessions) }]}
              />
            </Card>

            <Card span={12} title="Jenis KBGO menurut tingkat risiko" sub="Jumlah sesi; warna lebih gelap berarti lebih banyak">
              <Matrix rows={data.typeByRisk.rows} cols={data.typeByRisk.risks.map((r) => r.label)} />
            </Card>

            <Card span={5} title="Status kasus" sub="Kasus yang dibuat pada periode ini">
              <ShareBar items={statusItems} colorOf={(d) => STATUS_COLORS[d.key]} />
              <h4 className="st-subhead">Kasus per tingkat risiko</h4>
              <HBars
                items={data.risk.map((r) => ({ ...r, value: r.cases }))}
                colorOf={(d) => RISK_COLORS[d.key] || '#c9c3d3'}
                labelWidth={110}
              />
            </Card>

            <Card
              span={7}
              title="Umur kasus yang belum selesai"
              sub={data.oldestOpenDays != null ? `Kondisi saat ini, kasus tertua ${dec(data.oldestOpenDays, 0)} hari` : 'Kondisi saat ini'}
              table={{
                cols: ['Umur', 'Terbuka', 'Diproses'],
                rows: data.caseAging.map((a) => [a.label, num(a.open), num(a.inProgress)]),
              }}
            >
              <Legend items={[{ label: 'Terbuka', color: STATUS_COLORS.open }, { label: 'Diproses', color: STATUS_COLORS.in_progress }]} />
              <StackBars
                items={data.caseAging}
                parts={[{ key: 'open', label: 'Terbuka', color: STATUS_COLORS.open }, { key: 'inProgress', label: 'Diproses', color: STATUS_COLORS.in_progress }]}
              />
            </Card>

            <Card span={12} title="Waktu penyelesaian per jenis" sub="Median dari kasus dibuat sampai ditandai selesai">
              <DataTable
                cols={['Jenis', 'Selesai', 'Median']}
                rows={[...data.resolutionByType].sort((a, b) => b.closed - a.closed).map((r) => [r.label, num(r.closed), hours(r.medianHours)])}
              />
            </Card>

            <Card
              span={8}
              title="Jam ramai"
              sub={`Sesi per jam (WIB). Puncak pukul ${pad(data.peakHour ?? 0)}.00, ${pct(data.nightShare, 0)} sesi terjadi malam hari (22.00 sampai 06.00)`}
              table={{ cols: ['Jam', 'Sesi'], rows: hourItems.map((d) => [d.title, num(d.value)]) }}
            >
              <Columns items={hourItems} highlight={(d, i) => i === data.peakHour} />
            </Card>

            <Card span={4} title="Hari ramai" sub="Sesi per hari dalam seminggu" table={{ cols: ['Hari', 'Sesi'], rows: dayItems.map((d) => [d.label, num(d.value)]) }}>
              <Columns items={dayItems} />
            </Card>

            <Card span={12} title="Pola waktu" sub="Hari dan jam sesi dimulai (WIB)">
              <HourHeatmap heatmap={data.heatmap} />
            </Card>

            <Card
              span={6}
              title="Panjang percakapan"
              sub="Jumlah pesan pengguna per sesi"
              table={{ cols: ['Pesan', 'Sesi'], rows: data.engagement.map((e) => [e.label, num(e.sessions)]) }}
            >
              <HBars items={data.engagement.map((e) => ({ ...e, value: e.sessions }))} labelWidth={120} />
            </Card>

            <Card
              span={6}
              title="Kedalaman bantuan"
              sub="Tingkat dukungan tertinggi yang diberikan Silaras"
              table={{ cols: ['Tingkat', 'Sesi'], rows: data.depth.map((e) => [e.label, num(e.sessions)]) }}
            >
              <HBars items={data.depth.map((e) => ({ ...e, value: e.sessions }))} labelWidth={150} />
            </Card>
          </div>

          <p className="st-foot">
            Statistik hanya memakai data agregat tanpa isi percakapan atau identitas. Di file ekspor, angka 1 sampai 4 ditampilkan sebagai &quot;&lt;5&quot; untuk melindungi privasi.
            Diperbarui {new Date(data.generatedAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}.
          </p>
        </div>
      )}
    </div>
  );
}
