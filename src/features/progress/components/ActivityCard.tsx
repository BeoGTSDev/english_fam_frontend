import { Icon } from '../../../shared/ui/Icon'
import { Card } from '../../../shared/ui/ui'
import type { ProgressCopy } from '../progress.copy'
import type { Activity, StudyDay } from '../progress.types'

const shade = (day: StudyDay) => {
  const amount = day.answers + day.lessons * 3
  return amount === 0
    ? 'bg-track'
    : amount < 6
      ? 'bg-action/35'
      : amount < 15
        ? 'bg-action/65'
        : 'bg-action'
}

export function ActivityCard({
  activity,
  locale,
  c,
}: {
  activity: Activity
  locale: string
  c: ProgressCopy
}) {
  const format = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'numeric',
    timeZone: 'UTC',
  })
  return (
    <Card>
      <div className="flex items-center gap-3">
        <span
          className={`grid size-12 place-items-center rounded-xl ${activity.streak ? 'bg-warning-soft text-warning' : 'bg-hover text-ink-soft'}`}
        >
          <Icon name="flame" className="size-6" />
        </span>
        <div>
          <p className="text-lg font-bold">
            {activity.streak ? c.streak(activity.streak) : c.noStreak}
          </p>
          <p className="text-sm text-ink-soft">{c.week}</p>
        </div>
      </div>
      <ol className="mt-4 grid grid-cols-14 gap-1 sm:gap-2">
        {activity.days.map((day) => {
          const label = c.dayLabel(
            format.format(new Date(`${day.date}T00:00:00Z`)),
            day.answers,
            day.lessons,
          )
          return (
            <li key={day.date} title={label}>
              <span className="sr-only">{label}</span>
              <span
                aria-hidden="true"
                className={`block h-8 rounded-md ${shade(day)}`}
              />
            </li>
          )
        })}
      </ol>
      <p
        aria-hidden="true"
        className="mt-3 flex items-center justify-end gap-1.5 text-xs text-ink-soft"
      >
        {c.less}
        {['bg-track', 'bg-action/35', 'bg-action/65', 'bg-action'].map(
          (tone) => (
            <span key={tone} className={`size-3 rounded-sm ${tone}`} />
          ),
        )}
        {c.more}
      </p>
    </Card>
  )
}
