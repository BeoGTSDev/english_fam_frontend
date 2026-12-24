import { useCallback } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { Icon } from '../../../shared/ui/Icon'
import {
  Avatar,
  Badge,
  EmptyState,
  focusRing,
  LoadFailed,
  Loading,
} from '../../../shared/ui/ui'
import { Welcome } from '../../../shared/ui/Welcome'
import { WaitingToMark } from '../../writing'
import { assignedStudents } from '../api/progress-api'
import { dayFormat, progressCopy } from '../progress.copy'

export function GuardianStudentsPage({
  request,
  locale,
  displayName,
}: {
  request: AuthorizedApiRequest
  locale: string
  displayName: string
}) {
  const c = progressCopy(locale)
  const g = c.guardian
  const day = dayFormat(locale)
  const students = useLoad(
    'students',
    useCallback(
      (signal: AbortSignal) => assignedStudents(request, signal),
      [request],
    ),
  )
  return (
    <div className="space-y-5">
      <Welcome hello={g.hello} name={displayName} locale={locale} />
      <WaitingToMark request={request} locale={locale} />
      <section className="space-y-3">
        <h3 className="text-lg font-semibold">{g.list}</h3>
        {students.failed ? (
          <LoadFailed
            message={c.failed}
            retry={c.retry}
            onRetry={students.reload}
          />
        ) : !students.value ? (
          <Loading label={c.loading} />
        ) : students.value.length === 0 ? (
          <EmptyState icon="users" title={g.none}>
            {g.noneText}
          </EmptyState>
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {students.value.map((student) => (
              <li key={student.id}>
                <a
                  href={`#/student/${student.id}`}
                  className={`flex h-full items-start gap-4 rounded-2xl border border-line-soft bg-surface p-4 shadow-card transition-colors hover:border-action ${focusRing}`}
                >
                  <Avatar name={student.name} />
                  <span className="min-w-0 grow">
                    <span className="block text-lg font-semibold break-words">
                      {student.name}
                    </span>
                    <span className="block text-sm text-ink-soft">
                      {student.grade ? c.grade(student.grade) : g.noGrade}
                      {' · '}
                      {g.steps[student.nextStep]}
                    </span>
                    <span className="mt-1 block text-sm text-ink-soft">
                      {student.lastActiveOn
                        ? g.last(day(student.lastActiveOn))
                        : g.never}
                    </span>
                    <span className="mt-3 flex flex-wrap gap-2">
                      {student.streak > 0 && (
                        <Badge tone="info">{c.streak(student.streak)}</Badge>
                      )}
                      {student.alertCount > 0 ? (
                        <Badge tone="warning">
                          {g.alertCount(student.alertCount)}
                        </Badge>
                      ) : (
                        student.nextStep === 'LEARN' && (
                          <Badge tone="success">{g.fine}</Badge>
                        )
                      )}
                    </span>
                  </span>
                  <Icon name="next" className="mt-3 size-5 text-ink-soft" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
