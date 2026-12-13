export default function QuickOptions({ options, onSelect }) {
  return (
    <div className="quick-options" role="group" aria-label="Pilihan balasan cepat">
      {options.map((opt, i) => (
        <button key={i} type="button" className="qopt" onClick={() => onSelect(opt)}>
          {opt}
        </button>
      ))}
    </div>
  );
}
