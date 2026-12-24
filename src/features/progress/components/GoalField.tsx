import { Segmented } from '../../../shared/ui/Segmented'
import type { ProgressCopy } from '../progress.copy'

const goals = ['5', '10', '20'] as const

/** Such as "Medium · 10". */
export const goalName = (points: number, c: ProgressCopy) => {
  const name = c.goal.options[goals.findIndex((goal) => +goal === points)]
  return name ? `${name} · ${points}` : String(points)
}

export const GoalField = ({
  value,
  onChange,
  hideLabel,
  c,
}: {
  value: number
  onChange: (points: number) => void
  hideLabel?: boolean
  c: ProgressCopy
}) => (
  <div className="space-y-2">
    <Segmented
      hideLabel={hideLabel}
      label={c.goal.label}
      options={goals.map((goal) => ({ value: goal, text: goalName(+goal, c) }))}
      value={String(value) as (typeof goals)[number]}
      onChange={(goal) => onChange(Number(goal))}
    />
    <dl className="space-y-1">
      {c.goal.how.map(([what, points]) => (
        <div key={what} className="flex justify-between gap-4">
          <dt className="text-ink-soft">{what}</dt>
          <dd className="font-medium">{points}</dd>
        </div>
      ))}
    </dl>
  </div>
)
