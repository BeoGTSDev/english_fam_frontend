import { useCallback, useMemo } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { FieldRow } from '../../../shared/ui/EditRow'
import { Row } from '../../../shared/ui/List'
import { Button } from '../../../shared/ui/ui'
import { createProgressApi } from '../api/progress-api'
import { progressCopy } from '../progress.copy'
import { GoalField, goalName } from './GoalField'

/** The daily goal in the student's own profile. */
export function GoalRow({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = progressCopy(locale)
  const api = useMemo(() => createProgressApi(request), [request])
  const home = useLoad(
    'goal',
    useCallback(
      (signal: AbortSignal) => createProgressApi(request, signal).home(),
      [request],
    ),
  )
  if (!home.value)
    return (
      <Row
        detail
        title={c.goal.title}
        note={home.failed ? c.failed : c.loading}
        end={
          home.failed && (
            <Button kind="link" onClick={home.reload}>
              {c.retry}
            </Button>
          )
        }
      />
    )
  const { goal } = home.value.activity.today
  return (
    <FieldRow
      label={c.goal.title}
      value={c.goal.each(goalName(goal, c))}
      start={goal}
      save={async (points) => {
        await api.setGoal(points)
        home.reload()
      }}
      messageFor={() => c.goal.failed}
    >
      {(value, onChange) => (
        <GoalField hideLabel value={value} onChange={onChange} c={c} />
      )}
    </FieldRow>
  )
}
