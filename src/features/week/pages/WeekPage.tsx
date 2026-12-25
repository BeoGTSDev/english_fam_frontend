import { useCallback, useMemo, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { dayOf } from '../../../shared/i18n/language'
import { addDays } from '../../../shared/i18n/week'
import { Segmented } from '../../../shared/ui/Segmented'
import {
  BackLink,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { ReportSection } from '../components/ReportSection'
import { Timetable } from '../components/Timetable'
import { WeekPicker } from '../components/WeekPicker'
import { createWeekApi, weekBase, type Week } from '../week-api'
import { weekCopy } from '../week.copy'

/** Monday of the family's week. */
const thisWeek = () => {
  const today = dayOf(Date.now())
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7
  return addDays(today, -weekday)
}
const isDate = (text = '') => /^\d{4}-\d{2}-\d{2}$/.test(text)

/** `[student/](timetable|report)[/monday]`; a student has only an own week. */
export function WeekPage({
  request,
  locale,
  param,
  role,
}: {
  request: AuthorizedApiRequest
  locale: string
  param: string
  role: 'STUDENT' | 'GUARDIAN' | 'ADMIN'
}) {
  const c = weekCopy(locale)
  const [studentId = '', opened, from] =
    role === 'STUDENT' ? ['', ...param.split('/')] : param.split('/')
  const [part, setPart] = useState<'timetable' | 'report'>(
    opened === 'report' ? 'report' : 'timetable',
  )
  const current = thisWeek()
  const [start, setStart] = useState(isDate(from) ? from! : current)
  const base = weekBase(role, studentId)
  const api = useMemo(() => createWeekApi(request, base), [request, base])
  const loaded = useLoad(
    start,
    useCallback(
      (signal: AbortSignal) => createWeekApi(request, base, signal).week(start),
      [request, base, start],
    ),
  )
  const week = loaded.value
  const [known, setKnown] = useState<Week>()
  if (week && known !== week) setKnown(week)
  // Only a timetable can be looked at ahead.
  const last = part === 'report' ? current : addDays(current, 7)
  return (
    <div className="space-y-5">
      <div>
        {role !== 'STUDENT' && (
          <BackLink
            href={role === 'ADMIN' ? '#/weeks' : `#/student/${studentId}`}
            text={c.back}
          />
        )}
        <PageHeader
          title={role === 'STUDENT' ? c.title : (known?.name ?? c.childTitle)}
        />
      </div>
      <div
        className={`flex flex-wrap items-center justify-between gap-3 ${part === 'report' && !known?.past.length ? 'max-w-3xl' : ''}`}
      >
        <div className="grow sm:max-w-sm">
          <Segmented
            hideLabel
            label={c.part}
            options={[
              { value: 'timetable', text: c.timetable },
              { value: 'report', text: c.report },
            ]}
            value={part}
            onChange={(next) => {
              setPart(next)
              if (next === 'report' && start > current) setStart(current)
              // Loading the page again opens the same part.
              window.history.replaceState(
                null,
                '',
                `#/week/${studentId ? `${encodeURIComponent(studentId)}/` : ''}${next}`,
              )
            }}
          />
        </div>
        <div className="grow sm:grow-0">
          <WeekPicker
            start={start}
            first={known?.firstWeek ?? start}
            last={last}
            onChange={setStart}
            locale={locale}
            c={c}
          />
        </div>
      </div>
      {loaded.failed ? (
        <LoadFailed
          message={c.failed}
          retry={c.retry}
          onRetry={loaded.reload}
        />
      ) : !week ? (
        <Loading label={c.loading} />
      ) : (
        // Both stay, so that a report that is being written is not lost.
        <>
          <div hidden={part !== 'timetable'}>
            <Timetable
              key={week.startsOn}
              week={week}
              api={api}
              editable={role !== 'ADMIN' && start >= current}
              onChanged={loaded.reload}
              locale={locale}
              c={c}
            />
          </div>
          <div hidden={part !== 'report'}>
            <ReportSection
              week={week}
              api={api}
              role={role}
              onChanged={loaded.reload}
              onOpen={(monday) => {
                setStart(monday)
                window.scrollTo({ top: 0 })
              }}
              locale={locale}
              c={c}
            />
          </div>
        </>
      )}
    </div>
  )
}
