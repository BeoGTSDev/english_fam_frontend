import { useCallback, useMemo, useState } from 'react'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import { useLoad } from '../../shared/hooks/useLoad'
import { usePages } from '../../shared/hooks/usePages'
import { languageOf } from '../../shared/i18n/language'
import { DateField } from '../../shared/ui/DateField'
import { Segmented } from '../../shared/ui/Segmented'
import { Select } from '../../shared/ui/Select'
import {
  BackLink,
  Button,
  Card,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../shared/ui/ui'
import { createAccountsApi } from '../accounts'
import { ChangeList } from './ChangeList'
import {
  changeKinds,
  createOperationsApi,
  type ChangeFilter,
  type ChangeKind,
} from './operations-api'
import {
  dayOf,
  operationsCopy,
  operationsFormat,
  personName,
  type OperationsCopy,
  type OperationsFormat,
} from './operations.copy'

const pageSize = 30

/** Vietnam time to the time of the server. */
const moment = (date: string, time: string) =>
  new Date(`${date}T${time}:00+07:00`).toISOString()
const daysAgo = (days: number) => dayOf(Date.now() - days * 86_400_000)
const halfHours = Array.from(
  { length: 49 },
  (_, index) =>
    `${String(Math.floor(index / 2)).padStart(2, '0')}:${index % 2 ? '30' : '00'}`,
)

function More({
  more,
  c,
}: {
  more: ReturnType<typeof usePages>['more']
  c: OperationsCopy
}) {
  if (!more) return null
  return more.failed ? (
    <LoadFailed message={c.failed} retry={c.retry} onRetry={more.load} />
  ) : (
    <Button
      kind="secondary"
      icon="down"
      disabled={more.busy}
      onClick={more.load}
    >
      {c.more}
    </Button>
  )
}

/** Everything behind one line, each with its own time. */
function Events({
  group,
  filter,
  request,
  locale,
  c,
  format,
}: {
  group: string
  filter: ChangeFilter
  request: AuthorizedApiRequest
  locale: string
  c: OperationsCopy
  format: OperationsFormat
}) {
  const pages = usePages(
    group,
    useCallback(
      (cursor: string | null, signal?: AbortSignal) =>
        createOperationsApi(request, signal).events(group, filter, cursor),
      [request, group, filter],
    ),
  )
  if (pages.failed)
    return (
      <LoadFailed message={c.failed} retry={c.retry} onRetry={pages.reload} />
    )
  if (!pages.items) return <Loading label={c.loading} />
  return (
    <div className="space-y-3">
      <ul className="max-h-96 space-y-2 overflow-y-auto rounded-xl bg-hover px-4 py-3 text-sm">
        {pages.items.map((event) => (
          <li key={event.id} className="flex gap-4">
            <time
              dateTime={event.at}
              className="shrink-0 text-ink-soft tabular-nums"
            >
              {format.exactTime(event.at)}
            </time>
            <div className="min-w-0 space-y-1 break-words">
              {event.names.length
                ? event.names.map((name, index) => (
                    <p key={index}>{name[languageOf(locale)]}</p>
                  ))
                : event.target
                  ? personName(c, event.target)
                  : c.items(event.items)}
            </div>
          </li>
        ))}
      </ul>
      <More more={pages.more} c={c} />
    </div>
  )
}

/** A day and a time, together one end of the span that is shown. */
function MomentField({
  label,
  date,
  time,
  onDate,
  onTime,
  c,
}: {
  label: string
  date: string
  time: string
  onDate: (date: string) => void
  onTime: (time: string) => void
  c: OperationsCopy
}) {
  return (
    <div className="relative grid items-end gap-2 sm:grid-cols-[1fr_6.5rem]">
      <DateField
        tallLabel
        label={label}
        parts={c.filters.date}
        value={date}
        onChange={(value) => value && onDate(value)}
      />
      {/* On phones it stands in the line of the name. */}
      <div className="max-sm:absolute max-sm:top-0 max-sm:right-0 max-sm:w-28">
        <Select
          hideLabel
          label={`${label}: ${c.filters.hour}`}
          options={halfHours.map((value) => ({ value, text: value }))}
          value={time}
          onChange={onTime}
        />
      </div>
    </div>
  )
}

type Period = 'all' | 'day' | 'week' | 'month' | 'custom'

export function ChangesPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = operationsCopy(locale)
  const f = c.filters
  const format = operationsFormat(locale, c)
  const [period, setPeriod] = useState<Period>('all')
  const [span, setSpan] = useState(() => ({
    fromDate: daysAgo(6),
    fromTime: '00:00',
    toDate: daysAgo(0),
    toTime: '24:00',
  }))
  const [kind, setKind] = useState<ChangeKind | 'ANY'>('ANY')
  const [person, setPerson] = useState('ANY')
  const [open, setOpen] = useState('')
  const people = useLoad(
    'people',
    useCallback(
      (signal: AbortSignal) => createAccountsApi(request).list(signal),
      [request],
    ),
  )
  const filter = useMemo((): ChangeFilter => {
    const first = { day: 0, week: 6, month: 29 }
    return {
      ...(period === 'custom'
        ? {
            from: moment(span.fromDate, span.fromTime),
            to: moment(span.toDate, span.toTime),
          }
        : period !== 'all' && {
            from: moment(daysAgo(first[period]), '00:00'),
          }),
      ...(kind !== 'ANY' && { kind }),
      ...(person !== 'ANY' && { person }),
    }
  }, [period, span, kind, person])
  const wrongOrder = Boolean(
    filter.from && filter.to && filter.from >= filter.to,
  )
  const pages = usePages(
    JSON.stringify(filter),
    useCallback(
      async (cursor: string | null, signal?: AbortSignal) =>
        wrongOrder
          ? { items: [], next: null }
          : createOperationsApi(request, signal).changes(
              filter,
              cursor,
              pageSize,
            ),
      [request, filter, wrongOrder],
    ),
  )
  const change = (next: Partial<typeof span>) => setSpan({ ...span, ...next })
  return (
    <div className="space-y-4">
      <div>
        <BackLink href="#/operations" text={c.back} />
        <PageHeader title={c.all} />
      </div>
      <div className="space-y-3">
        <div className="grid gap-3 lg:grid-cols-[24rem_1fr]">
          <Segmented
            hideLabel
            label={f.time}
            options={(['all', 'day', 'week', 'month'] as const).map(
              (value) => ({
                value,
                text: f[value],
              }),
            )}
            value={period === 'custom' ? '' : period}
            onChange={setPeriod}
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              hideLabel
              label={f.kind}
              options={[
                { value: 'ANY' as const, text: f.anyKind },
                ...changeKinds.map((value) => ({
                  value,
                  text: f.kinds[value],
                })),
              ]}
              value={kind}
              onChange={setKind}
            />
            <Select
              hideLabel
              label={f.person}
              options={[
                { value: 'ANY', text: f.anyone },
                ...(people.value ?? []).map((item) => ({
                  value: item.profile_id,
                  text: item.display_name,
                })),
              ]}
              value={person}
              onChange={setPerson}
            />
          </div>
        </div>
        {period === 'custom' && (
          <div className="grid gap-3 lg:grid-cols-2 lg:gap-6">
            <MomentField
              label={f.from}
              date={span.fromDate}
              time={span.fromTime}
              onDate={(fromDate) => change({ fromDate })}
              onTime={(fromTime) => change({ fromTime })}
              c={c}
            />
            <MomentField
              label={f.to}
              date={span.toDate}
              time={span.toTime}
              onDate={(toDate) => change({ toDate })}
              onTime={(toTime) => change({ toTime })}
              c={c}
            />
          </div>
        )}
        <Button
          kind="soft"
          onClick={() => setPeriod(period === 'custom' ? 'all' : 'custom')}
        >
          {period === 'custom' ? f.noCustom : f.custom}
        </Button>
      </div>
      {pages.failed ? (
        <LoadFailed message={c.failed} retry={c.retry} onRetry={pages.reload} />
      ) : !pages.items ? (
        <Loading label={c.loading} />
      ) : pages.items.length ? (
        <Card>
          <ChangeList
            groups={pages.items}
            open={{
              id: open,
              toggle: (id) => setOpen(open === id ? '' : id),
              render: (group) => (
                <Events
                  group={group.id}
                  filter={filter}
                  request={request}
                  locale={locale}
                  c={c}
                  format={format}
                />
              ),
            }}
            c={c}
            format={format}
          />
        </Card>
      ) : (
        <p role="status" className="text-ink-soft">
          {wrongOrder ? f.wrongOrder : c.noMatch}
        </p>
      )}
      <More more={pages.more} c={c} />
    </div>
  )
}
