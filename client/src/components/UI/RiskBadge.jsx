const RISK_LABELS = {
  rendah: 'Tingkat risiko: rendah',
  sedang: 'Tingkat risiko: sedang',
  tinggi: 'Tingkat risiko: tinggi',
  krisis: 'Situasi krisis',
};

const RISK_COLORS = {
  rendah: { bg: '#eef8f1', border: '#d5eedd', text: '#22704c', dot: 'var(--risk-low)' },
  sedang: { bg: '#fdf6e8', border: '#f2e2b8', text: '#80530a', dot: 'var(--risk-mid)' },
  tinggi: { bg: '#fdece3', border: '#f6cdb8', text: '#a8431c', dot: 'var(--risk-high)' },
  krisis: { bg: '#fbe7e7', border: '#f0bcbc', text: '#a32d2d', dot: 'var(--risk-crisis)' },
};

export default function RiskBadge({ level }) {
  const known = level && RISK_LABELS[level];
  const label = known ? RISK_LABELS[level] : 'Ruang aman untuk bercerita';
  const color = known ? RISK_COLORS[level] : { bg: '#f1e7fd', border: '#e6d2fb', text: 'var(--brand-700)', dot: 'var(--brand-700)' };

  return (
    <div className="risk-pill" style={{ background: color.bg, borderColor: color.border, color: color.text }} title={label}>
      <span className="d" style={{ background: color.dot }} aria-hidden="true"></span> <span className="label">{label}</span>
    </div>
  );
}
