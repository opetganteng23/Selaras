export default function QuickOptions({ options, onSelect }) {
  return (
    <div className="quick-options">
      {options.map((opt, i) => (
        <button key={i} className="qopt" onClick={() => onSelect(opt)}>
          {opt}
        </button>
      ))}
    </div>
  );
}
