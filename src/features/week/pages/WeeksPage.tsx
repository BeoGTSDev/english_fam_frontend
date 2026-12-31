import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { gradeName } from '../../../shared/i18n/school-grade'
import { addDays, shortDate } from '../../../shared/i18n/week'
import { Icon } from '../../../shared/ui/Icon'
import { List, Row } from '../../../shared/ui/List'
import {
  Avatar,
  Badge,
  EmptyState,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { statusTone } from '../components/ReportSection'
import { WeekPicker } from '../components/WeekPicker'
import { studyTimes } from '../report/report-word'
import { createWeekApi, type StudentWeek } from '../week-api'
import { weekCopy } from '../week.copy'

const firstWeek = '2026-12-21'

/** Seven squares: studied, planned but missed, still to come, or nothing. */
const Days = ({
  days,
  locale,
  className,
}: {
  days: StudentWeek['days']
  locale: string
  className: string
}) => (
  <span
    aria-hidden="true"
    className={`gap-1.5 max-lg:grid-cols-7 ${className}`}
  >
    {days.map((day) => (
      <span
        key={day.date}
        className={`grid h-7 place-items-center lg:w-7 rounded-md text-xs ${
          day.studied
            ? 'bg-success-soft text-success'
            : day.states.includes('MISSED')
              ? 'bg-warning-soft text-warning'
              : day.states.length
                ? 'border border-line'
                : 'bg-track'
        }`}
      >
        {day.studied ? (
          <Icon name="check" className="size-3.5" />
        ) : day.states.includes('MISSED') ? (
          <span className="h-0.5 w-2 rounded-full bg-current" />
        ) : (
          shortDate(locale, day.date, 'narrow').split(',')[0]
        )}
      </span>
    ))}
  </span>
)

/** Every student's week in one list, for the administrator. */
export function WeeksPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = weekCopy(locale)
  const [start, setStart] = useState('')
  const weeks = useLoad(
    start,
    useCallback(
      (signal: AbortSignal) => createWeekApi(request, '', signal).all(start),
      [request, start],
    ),
  )
  const [current, setCurrent] = useState('')
  if (weeks.value && !start && current !== weeks.value.startsOn)
    setCurrent(weeks.value.startsOn)
  const shown = start || current
  return (
    <div className="space-y-5">
      <PageHeader
        title={c.allTitle}
        action={
          shown && (
            <WeekPicker
              start={shown}
              first={firstWeek}
              last={addDays(current, 7)}
              onChange={setStart}
              locale={locale}
              c={c}
            />
          )
        }
      />
      {weeks.failed ? (
        <LoadFailed message={c.failed} retry={c.retry} onRetry={weeks.reload} />
      ) : !weeks.value ? (
        <Loading label={c.loading} shape="people" />
      ) : weeks.value.students.length === 0 ? (
        <EmptyState title={c.noStudents} />
      ) : (
        <List>
          {weeks.value.students.map((student) => {
            const times = studyTimes(student.days)
            const handed = student.reportStatus && (
              <Badge plain tone={statusTone[student.reportStatus]}>
                <span className="text-sm">
                  {c.status[student.reportStatus]}
                </span>
              </Badge>
            )
            return (
              <Row
                key={student.id}
                href={`#/week/${student.id}/${student.reportStatus?.startsWith('HANDED') ? 'report' : 'timetable'}/${shown}`}
                lead={<Avatar name={student.name} />}
                title={student.name}
                note={
                  <>
                    {[
                      ...(student.grade
                        ? [gradeName(student.grade, languageOf(locale))]
                        : []),
                      ...(times[1]
                        ? [c.sessions(...times)]
                        : student.studyDays
                          ? [c.studyDaysShort(student.studyDays)]
                          : []),
                    ].join(' · ')}
                    <span className="block lg:hidden">{handed}</span>
                    <Days
                      days={student.days}
                      locale={locale}
                      className="mt-1.5 grid lg:hidden"
                    />
                  </>
                }
                end={
                  <>
                    <Days
                      days={student.days}
                      locale={locale}
                      className="hidden lg:flex"
                    />
                    <span className="hidden w-36 justify-end lg:flex">
                      {handed}
                    </span>
                  </>
                }
              />
            )
          })}
        </List>
      )}
    </div>
  )
}
