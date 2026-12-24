import type { ProgressCopy } from '../progress.copy'
import type { StudyDay } from '../progress.types'

const shade = (day: StudyDay) =>
  day.points === 0
    ? 'bg-track'
    : day.goalReached
      ? 'bg-action'
      : day.points * 2 < day.goal
        ? 'bg-action/35'
        : 'bg-action/60'

/** One small block for each day; a full color means the goal was reached. */
export function DayStrip({
  days,
  names,
  locale,
  c,
}: {
  days: StudyDay[]
  /** Short day names below the blocks. */
  names?: string[]
  locale: string
  c: ProgressCopy
}) {
  const format = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'numeric',
    timeZone: 'UTC',
  })
  return (
    <ol className={`flex ${days.length === 7 ? 'gap-3' : 'gap-1'}`}>
      {days.map((day, index) => {
        const label = c.dayLabel(
          format.format(new Date(`${day.date}T00:00:00Z`)),
          day.answers,
          day.lessons,
        )
        return (
          <li key={day.date} title={label} className="max-w-7 min-w-0 flex-1">
            <span className="sr-only">{label}</span>
            <span
              aria-hidden="true"
              className={`block h-6 rounded-md ${shade(day)}`}
            />
            {names && (
              <span
                aria-hidden="true"
                className="mt-1 block text-center text-sm text-ink-soft"
              >
                {names[index]}
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}
