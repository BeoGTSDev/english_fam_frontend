import type { ReactNode } from 'react'
import { Icon } from '../../../shared/ui/Icon'
import { Card } from '../../../shared/ui/ui'

export function Score({
  title,
  score,
  good,
  children,
}: {
  title: string
  score: string
  good: boolean
  children?: ReactNode
}) {
  return (
    <Card className="text-center">
      <span
        className={`mx-auto grid size-16 place-items-center rounded-full ${good ? 'bg-warning-soft text-warning' : 'bg-brand-subtle text-action'}`}
      >
        <Icon name={good ? 'star' : 'spark'} className="size-8" />
      </span>
      <div role="status">
        <p className="mt-4 text-2xl font-bold">{title}</p>
        <p className="mt-1 text-lg text-ink-soft tabular-nums">{score}</p>
      </div>
      {children && (
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {children}
        </div>
      )}
    </Card>
  )
}
