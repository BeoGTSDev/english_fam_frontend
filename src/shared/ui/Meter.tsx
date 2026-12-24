/** A labelled bar; the numbers are always written out as well. */
export function Meter({
  label,
  value,
  max,
  text = `${value}/${max}`,
}: {
  label: string
  value: number
  max: number
  /** Says the numbers in words. */
  text?: string
}) {
  const percent = max > 0 ? Math.min(100, Math.floor((value / max) * 100)) : 0
  return (
    <div>
      <p className="flex justify-between gap-3 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-ink-soft tabular-nums">{text}</span>
      </p>
      <div
        aria-hidden="true"
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-track"
      >
        <div
          className={`h-full rounded-full transition-[width] ${percent === 100 ? 'bg-success' : 'bg-action'}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}
