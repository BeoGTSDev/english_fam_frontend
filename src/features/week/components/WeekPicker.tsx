import { addDays, shortDate, weekNumber } from '../../../shared/i18n/week'
import { Icon } from '../../../shared/ui/Icon'
import { focusRing } from '../../../shared/ui/ui'
import type { WeekCopy } from '../week.copy'

/** One week further back or forward. */
export function WeekPicker({
  start,
  first,
  last,
  onChange,
  locale,
  c,
}: {
  start: string
  /** The Mondays between which one can go. */
  first: string
  last: string
  onChange: (start: string) => void
  locale: string
  c: WeekCopy
}) {
  const step = (label: string, days: number, rest: boolean) => (
    <button
      type="button"
      aria-label={label}
      disabled={rest}
      className={`grid size-11 shrink-0 place-items-center rounded-xl text-ink-soft hover:bg-hover hover:text-ink disabled:opacity-30 ${focusRing}`}
      onClick={() => onChange(addDays(start, days))}
    >
      <Icon name={days < 0 ? 'back' : 'next'} />
    </button>
  )
  return (
    <div className="flex w-full items-center justify-between gap-1 rounded-2xl border border-line-soft bg-surface p-1 sm:w-80">
      {step(c.before, -7, start <= first)}
      <p aria-live="polite" className="text-center">
        <span className="font-semibold">{c.week(weekNumber(start))}</span>{' '}
        <span className="whitespace-nowrap text-ink-soft">
          {shortDate(locale, start)} – {shortDate(locale, addDays(start, 6))}
        </span>
      </p>
      {step(c.after, 7, start >= last)}
    </div>
  )
}
