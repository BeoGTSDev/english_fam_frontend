import type { ReactNode } from 'react'

/** A few numbers with their names, two in a line on phones. */
export function Stats({
  items,
}: {
  items: readonly (readonly [label: string, value: ReactNode])[]
}) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line-soft bg-line-soft shadow-card lg:grid-cols-4">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="flex flex-col-reverse justify-end bg-surface px-4 py-3"
        >
          <dt className="text-sm text-ink-soft">{label}</dt>
          <dd className="text-xl font-bold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
