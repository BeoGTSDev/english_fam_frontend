import type { ProgressCopy } from '../progress.copy'

export function StatRow({
  lessons,
  mastered,
  learning,
  review,
  c,
}: {
  lessons: number
  mastered: number
  learning: number
  review: number
  c: ProgressCopy
}) {
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {(
        [
          [c.stats.lessons, lessons],
          [c.stats.mastered, mastered],
          [c.stats.learning, learning],
          [c.stats.review, review],
        ] as const
      ).map(([label, value]) => (
        <div
          key={label}
          className="flex flex-col-reverse justify-end rounded-2xl border border-line-soft bg-surface p-4 shadow-card"
        >
          <dt className="text-sm text-ink-soft">{label}</dt>
          <dd className="text-3xl font-bold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
