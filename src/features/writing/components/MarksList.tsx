import { Badge } from '../../../shared/ui/ui'
import type { WritingCopy } from '../writing.copy'
import { checks, type Marks } from '../writing.types'

const tones = ['neutral', 'info', 'success'] as const

export function MarksList({ marks, c }: { marks: Marks; c: WritingCopy }) {
  return (
    <ul className="divide-y divide-line-soft">
      {checks.map((check) => (
        <li
          key={check}
          className="flex items-center justify-between gap-3 py-2.5"
        >
          <span>{c.check[check]}</span>
          <Badge tone={tones[marks[check]] ?? 'neutral'}>
            {c.mark[marks[check]]}
          </Badge>
        </li>
      ))}
    </ul>
  )
}
