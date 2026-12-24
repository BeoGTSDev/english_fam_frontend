import { useState } from 'react'
import { Icon } from '../../shared/ui/Icon'
import { Button, buttonClass } from '../../shared/ui/ui'
import type { Warning } from './operations-api'
import type { OperationsCopy, OperationsFormat } from './operations.copy'
import type { Check } from './useHealth'

const looks = {
  good: ['bg-success-soft', 'text-success', 'check'],
  wait: ['bg-hover', 'text-ink-soft', null],
  warning: ['bg-warning-soft', 'text-warning', 'alert'],
  critical: ['border border-danger bg-danger-soft', 'text-danger', 'alert'],
} as const

function Banner({
  look,
  title,
  note,
  text,
  steps,
  link,
  onCheck,
  c,
}: {
  look: keyof typeof looks
  title: string
  note?: string
  text?: string
  steps?: string[]
  link?: string
  /** Something is wrong, so asking again is one tap away. */
  onCheck?: () => void
  c: OperationsCopy
}) {
  const [open, setOpen] = useState(false)
  const [background, color, icon] = looks[look]
  return (
    <div
      role={look === 'critical' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-2xl px-4 py-3 ${background}`}
    >
      {icon ? (
        <Icon name={icon} className={`mt-0.5 size-6 shrink-0 ${color}`} />
      ) : (
        <span
          aria-hidden="true"
          className={`mt-1 size-5 shrink-0 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin ${color}`}
        />
      )}
      <div className="min-w-0 grow">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <p className={`font-bold ${look === 'critical' ? color : ''}`}>
            {title}
          </p>
          {note && <p className="text-sm text-ink-soft">{note}</p>}
        </div>
        {text && <p className="mt-0.5 max-w-2xl">{text}</p>}
        {open && steps && (
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        )}
        {onCheck && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {open && link && (
              <a
                href={link}
                target="_blank"
                rel="noreferrer"
                className={buttonClass('primary')}
              >
                {c.open(link)}
              </a>
            )}
            {look === 'critical' && steps && !open && (
              <Button
                kind="soft"
                className="bg-surface"
                onClick={() => setOpen(true)}
              >
                {c.details}
              </Button>
            )}
            <Button kind="soft" className="bg-surface" onClick={onCheck}>
              {c.checkNow}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

const worstFirst = (a: Warning, b: Warning) =>
  Number(b.critical) - Number(a.critical)

/** One sentence when all is well; otherwise what is wrong and what to do. */
export function HealthBanner({
  check,
  onCheck,
  c,
  format,
}: {
  check: Check
  onCheck: () => void
  c: OperationsCopy
  format: OperationsFormat
}) {
  if (check.state === 'AGAIN')
    return <Banner look="wait" title={c.again} c={c} />
  if (check.state === 'STARTING')
    return <Banner look="wait" title={c.starting} text={c.startingText} c={c} />
  if (check.state === 'OFFLINE')
    return (
      <Banner
        look="warning"
        {...c.OFFLINE}
        note={c.since(format.moment(check.since))}
        onCheck={onCheck}
        c={c}
      />
    )
  if (check.state !== 'ANSWERED')
    return (
      <Banner
        look="critical"
        {...c.problems[check.state]}
        note={c.since(format.moment(check.since))}
        onCheck={onCheck}
        c={c}
      />
    )
  const { active, checkedAt } = check.health
  if (!active.length)
    return (
      <Banner
        look="good"
        title={c.ok}
        note={c.checked(format.exactTime(checkedAt))}
        c={c}
      />
    )
  return [...active]
    .sort(worstFirst)
    .map((warning) => (
      <Banner
        key={warning.kind}
        look={warning.critical ? 'critical' : 'warning'}
        {...c.problems[warning.kind]}
        note={
          warning.startedAt
            ? c.since(format.moment(warning.startedAt))
            : c.checked(format.exactTime(checkedAt))
        }
        onCheck={onCheck}
        c={c}
      />
    ))
}
