import { useCallback } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { List, Row } from '../../../shared/ui/List'
import {
  Badge,
  Button,
  EmptyState,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { createWritingApi } from '../api/writing-api'
import { writingCopy } from '../writing.copy'

const tones = {
  DRAFT: 'warning',
  SUBMITTED: 'neutral',
  MARKED: 'success',
} as const

/** What can still be written comes first. */
const order = ['DRAFT', null, 'SUBMITTED', 'MARKED']

export function StudentWritingPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = writingCopy(locale)
  const s = c.student
  const language = languageOf(locale)
  const tasks = useLoad(
    'writing',
    useCallback(
      (signal: AbortSignal) => createWritingApi(request, signal).tasks(),
      [request],
    ),
  )
  const own = (task: { grade: number }) => task.grade === tasks.value?.grade
  const sorted = [...(tasks.value?.tasks ?? [])].sort(
    (a, b) => order.indexOf(a.status) - order.indexOf(b.status),
  )
  const groups = [
    [s.own, sorted.filter(own)],
    [s.other, sorted.filter((task) => !own(task))],
  ] as const
  return (
    <div className="space-y-6">
      <PageHeader title={s.title} />
      {tasks.failed ? (
        <LoadFailed message={c.failed} retry={c.retry} onRetry={tasks.reload} />
      ) : tasks.value === undefined ? (
        <Loading label={c.loading} />
      ) : tasks.value === null ? (
        <EmptyState icon="pencil" title={s.early}>
          <Button
            className="mt-4"
            onClick={() => {
              window.location.hash = '/home'
            }}
          >
            {s.earlyLink}
          </Button>
        </EmptyState>
      ) : tasks.value.tasks.length === 0 ? (
        <EmptyState icon="pencil" title={s.none}>
          {s.noneText}
        </EmptyState>
      ) : (
        groups.map(
          ([title, items]) =>
            items.length > 0 && (
              <section key={title} className="space-y-3">
                <h3 className="text-lg font-semibold">{title}</h3>
                <List>
                  {items.map((task) => (
                    <Row
                      key={task.id}
                      title={task.title[language]}
                      note={[
                        ...(own(task) ? [] : [c.grade(task.grade)]),
                        c.words(task.minWords, task.maxWords),
                      ].join(' · ')}
                      end={
                        task.status && (
                          <Badge tone={tones[task.status]}>
                            {s.status[task.status]}
                          </Badge>
                        )
                      }
                      href={`#/writing-task/${task.id}`}
                    />
                  ))}
                </List>
              </section>
            ),
        )
      )}
    </div>
  )
}
