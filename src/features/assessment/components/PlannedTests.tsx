import { useCallback } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { Icon } from '../../../shared/ui/Icon'
import { List, Row } from '../../../shared/ui/List'
import { createTestApi } from '../api/test-api'
import { testCopy } from '../test.copy'
import { dayTime } from './TestWhen'

/** The tests ahead, for the home page of the student or of the parents. */
export function PlannedTests({
  request,
  locale,
  forParents = false,
}: {
  request: AuthorizedApiRequest
  locale: string
  /** Says whose test it is, and what will be recorded. */
  forParents?: boolean
}) {
  const c = testCopy(locale)
  const { value } = useLoad(
    'planned-tests',
    useCallback(
      (signal: AbortSignal) => createTestApi(request, signal).upcoming(),
      [request],
    ),
  )
  // The page around it works without it, so nothing is said when it fails.
  if (!value?.length) return null
  return (
    <List>
      {value.map((test) => (
        <Row
          key={test.id + test.student_id}
          href={forParents ? undefined : '#/placement'}
          lead={<Icon name="calendar" className="size-5 text-action" />}
          title={forParents ? `${test.student_name}: ${test.name}` : test.name}
          note={
            <>
              {c.when(dayTime(test.opens_at, locale), test.duration_minutes)}
              {forParents && <span className="block">{c.parents}</span>}
            </>
          }
        />
      ))}
    </List>
  )
}
