const RISK_LABELS = {
  rendah: 'Risiko Rendah',
  sedang: 'Risiko Sedang',
  tinggi: 'Risiko Tinggi',
  krisis: 'Situasi Krisis',
};

const RISK_COLORS = {
  rendah: { bg: '#dcfce7', text: '#166534' },
  sedang: { bg: '#fef9c3', text: '#854d0e' },
  tinggi: { bg: '#fee2e2', text: '#991b1b' },
  krisis: { bg: '#7f1d1d', text: '#ffffff' },
};

export default function RiskBadge({ level }) {
  if (!level || !RISK_LABELS[level]) return null;
  const color = RISK_COLORS[level];

  return (
    <span
      style={{
        display: 'inline-block',
        background: color.bg,
        color: color.text,
        borderRadius: 20,
        padding: '4px 12px',
        fontSize: 12,
        fontWeight: 600,
      }}
    >
      {RISK_LABELS[level]}
    </span>
  );
}
