import { useState } from 'react'
import { Icon } from '../../../shared/ui/Icon'
import { Meter } from '../../../shared/ui/Meter'
import { Segmented } from '../../../shared/ui/Segmented'
import { Alert, Card, focusRing } from '../../../shared/ui/ui'
import type { ProgressCopy } from '../progress.copy'
import type { Activity } from '../progress.types'
import { DayStrip } from './DayStrip'

const goals = ['5', '10', '20'] as const

/** Today's goal, the streak and the last two weeks. */
export function ActivityCard({
  activity,
  stars,
  onGoal,
  locale,
  c,
}: {
  activity: Activity
  stars: number
  /** Only the student changes the goal. */
  onGoal?: (points: number) => Promise<void>
  locale: string
  c: ProgressCopy
}) {
  const g = c.goal
  const { today } = activity
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const change = async (points: number) => {
    if (busy || points === today.goal) return
    setBusy(true)
    setFailed(false)
    try {
      await onGoal!(points)
    } catch {
      setFailed(true)
    }
    setBusy(false)
  }
  return (
    <Card className="space-y-4 p-4">
      <div className="flex items-center gap-3">
        <span
          className={`grid size-10 shrink-0 place-items-center rounded-xl ${activity.streak ? 'bg-warning-soft text-warning' : 'bg-hover text-ink-soft'}`}
        >
          <Icon name="flame" />
        </span>
        <p className="min-w-0 grow font-bold">
          {activity.streak ? c.streak(activity.streak) : c.noStreak}
        </p>
        <span className="flex shrink-0 items-center gap-1.5 font-bold text-warning tabular-nums">
          <Icon name="star" />
          {g.stars(stars)}
        </span>
      </div>
      <div>
        <Meter
          label={g.today}
          value={today.points}
          max={today.goal}
          text={g.points(today.points, today.goal)}
        />
        {today.goalReached && (
          <p className="mt-1.5 text-sm font-medium text-success">{g.reached}</p>
        )}
      </div>
      <div>
        <p className="mb-1.5 text-sm text-ink-soft">{c.week}</p>
        <DayStrip days={activity.days} locale={locale} c={c} />
      </div>
      {onGoal && (
        <div>
          <button
            type="button"
            aria-expanded={open}
            className={`-my-2 inline-flex min-h-11 items-center rounded-lg text-sm font-semibold text-action hover:underline ${focusRing}`}
            onClick={() => setOpen(!open)}
          >
            {open ? g.close : g.change}
          </button>
          {open && (
            <div className="mt-2 space-y-2">
              <Segmented
                label={g.label}
                options={goals.map((value, index) => ({
                  value,
                  text: `${g.options[index]} · ${value}`,
                }))}
                value={String(today.goal) as (typeof goals)[number]}
                onChange={(value) => void change(Number(value))}
              />
              <p className="text-sm text-ink-soft">{g.how}</p>
              {failed && <Alert tone="danger">{g.failed}</Alert>}
            </div>
          )}
        </div>
      )}
    </Card>
  )
}
