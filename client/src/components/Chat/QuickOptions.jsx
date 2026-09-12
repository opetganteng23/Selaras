export default function QuickOptions({ options, onSelect }) {
  return (
    <div style={{ padding: '8px 16px', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {options.map((opt, i) => (
        <button
          key={i}
          onClick={() => onSelect(opt)}
          style={{
            background: '#ede9fe',
            color: '#5b21b6',
            border: '1px solid #c4b5fd',
            borderRadius: 20,
            padding: '7px 14px',
            fontSize: 13,
            cursor: 'pointer',
            fontWeight: 500,
            fontFamily: 'inherit',
          }}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}
