import type { ReactNode } from 'react'
import { Badge, type Tone } from './ui'

export interface StatNote {
  text: string
  tone: Tone
}
const alarming: Partial<Record<Tone, string>> = {
  warning: 'bg-warning-soft',
  danger: 'bg-danger-soft',
}

/** Two, three or more numbers with their names. */
export function Stats({
  items,
}: {
  items: readonly (readonly [
    label: string,
    value: ReactNode,
    /** How good that is; something wrong colors the whole tile. */
    note?: StatNote,
  ])[]
}) {
  return (
    <dl
      className={`grid gap-px overflow-hidden rounded-2xl border border-line-soft bg-line-soft ${items.length === 3 ? 'grid-cols-3' : items.length === 6 ? 'grid-cols-2 lg:grid-cols-3' : 'grid-cols-2 lg:grid-cols-4'}`}
    >
      {items.map(([label, value, note]) => (
        <div
          key={label}
          className={`flex flex-col px-4 py-3 sm:px-5 ${(note && alarming[note.tone]) ?? 'bg-surface'}`}
        >
          <dt className="order-1 text-sm text-ink-soft">{label}</dt>
          <dd className="text-xl font-bold tabular-nums">{value}</dd>
          {note && (
            <dd className="order-2 mt-1 text-sm">
              <Badge plain tone={note.tone}>
                {note.text}
              </Badge>
            </dd>
          )}
        </div>
      ))}
    </dl>
  )
}
