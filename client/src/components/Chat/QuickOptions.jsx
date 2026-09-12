import { theme } from '../../styles/theme';

export default function QuickOptions({ options, onSelect }) {
  return (
    <div style={{ padding: '8px 16px', display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {options.map((opt, i) => (
        <button
          key={i}
          onClick={() => onSelect(opt)}
          style={{
            background: theme.primaryLight,
            color: theme.primaryDark,
            border: `1px solid ${theme.primaryBorder}`,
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
