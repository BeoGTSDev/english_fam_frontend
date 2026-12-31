import { useCallback } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { dayFormat, languageOf } from '../../../shared/i18n/language'
import { gradeName } from '../../../shared/i18n/school-grade'
import { Icon } from '../../../shared/ui/Icon'
import { List, Row } from '../../../shared/ui/List'
import {
  Avatar,
  Badge,
  EmptyState,
  givenName,
  LoadFailed,
  Loading,
} from '../../../shared/ui/ui'
import { Welcome } from '../../../shared/ui/Welcome'
import { PlannedTests } from '../../assessment'
import { WaitingToMark } from '../../writing'
import { assignedStudents } from '../api/progress-api'
import { progressCopy } from '../progress.copy'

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
  const studied = (on: string | null) => {
    if (!on) return g.never
    const ago = (days: number) =>
      day(new Date(Date.now() - days * 864e5).toISOString())
    return day(on) === ago(0)
      ? g.today
      : day(on) === ago(1)
        ? g.yesterday
        : g.last(day(on))
  }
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
      <PlannedTests forParents request={request} locale={locale} />
      <WaitingToMark request={request} locale={locale} />
      {students.value?.some((student) => student.reportToRead) && (
        <List>
          {students.value.map(
            (student) =>
              student.reportToRead && (
                <Row
                  key={student.id}
                  href={`#/week/${student.id}/report/${student.reportToRead}`}
                  lead={
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-subtle text-action">
                      <Icon name="calendar" />
                    </span>
                  }
                  title={g.readReport(givenName(student.name))}
                  note={g.readReportText}
                />
              ),
          )}
        </List>
      )}
      <section className="space-y-3">
        <h3 className="text-lg font-semibold">{g.list}</h3>
        {students.failed ? (
          <LoadFailed
            message={c.failed}
            retry={c.retry}
            onRetry={students.reload}
          />
        ) : !students.value ? (
          <Loading label={c.loading} shape="people" />
        ) : students.value.length === 0 ? (
          <EmptyState title={g.none}>{g.noneText}</EmptyState>
        ) : (
          <List>
            {students.value.map((student) => (
              <Row
                key={student.id}
                href={`#/student/${student.id}`}
                lead={<Avatar name={student.name} />}
                title={
                  <span className="text-lg font-semibold">{student.name}</span>
                }
                note={
                  <>
                    {[
                      student.grade
                        ? gradeName(student.grade, languageOf(locale))
                        : g.noGrade,
                      ...(student.nextStep === 'LEARN'
                        ? []
                        : [g.steps[student.nextStep]]),
                      ...(student.homework > student.overdueHomework
                        ? [
                            c.homework.open(
                              student.homework - student.overdueHomework,
                            ),
                          ]
                        : []),
                    ].join(' · ')}
                    <span className="block">
                      {[
                        studied(student.lastActiveOn),
                        ...(student.streak ? [c.streak(student.streak)] : []),
                      ].join(' · ')}
                    </span>
                    <span className="flex flex-wrap gap-x-3">
                      {student.overdueHomework > 0 && (
                        <Badge plain tone="warning">
                          {c.homework.overdueCount(student.overdueHomework)}
                        </Badge>
                      )}
                      {student.alertCount > 0 && (
                        <Badge plain tone="warning">
                          {g.hasAlerts}
                        </Badge>
                      )}
                    </span>
                  </>
                }
              />
            ))}
          </List>
        )}
      </section>
    </div>
  )
}
