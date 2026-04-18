import { RUBRIC_METRICS } from "../core/taskEnvelope";

export function ScoreRow({ label, hint, value, onChange }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-200">{label}</span>
        <span className="font-mono text-xs text-slate-400">{value}</span>
      </div>
      <input
        type="range"
        min={1}
        max={5}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1 w-full cursor-pointer accent-accent"
      />
      <p className="text-[10px] leading-tight text-slate-500">{hint}</p>
    </div>
  );
}

export function RubricBlock({ title, scores, onChange }) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-4">
      {title ? (
        <h4 className="text-xs font-bold uppercase tracking-wide text-slate-300">{title}</h4>
      ) : null}
      <div className={title ? "mt-3 space-y-3" : "space-y-3"}>
        {RUBRIC_METRICS.map((m) => (
          <ScoreRow
            key={m.key}
            label={m.label}
            hint={m.hint}
            value={scores[m.key]}
            onChange={(v) => onChange(m.key, v)}
          />
        ))}
      </div>
    </div>
  );
}
