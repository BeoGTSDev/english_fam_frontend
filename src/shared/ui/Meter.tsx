/** A labelled bar; the numbers are always written out as well. */
export function Meter({
  label,
  value,
  max,
}: {
  label: string
  value: number
  max: number
}) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div>
      <p className="flex justify-between gap-3 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-ink-soft tabular-nums">
          {value}/{max}
        </span>
      </p>
      <div
        aria-hidden="true"
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200"
      >
        <div
          className={`h-full rounded-full transition-[width] ${percent === 100 ? 'bg-success' : 'bg-action'}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}
