import { useState } from 'react'
import { shortDate } from '../../../shared/i18n/week'
import { Icon } from '../../../shared/ui/Icon'
import { List, Row } from '../../../shared/ui/List'
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  focusRing,
  type Tone,
} from '../../../shared/ui/ui'
import type { Slot, SlotInput, SlotState, Week, WeekApi } from '../week-api'
import type { WeekCopy } from '../week.copy'
import { SlotDialog } from './SlotDialog'

const tones: Record<SlotState, Tone> = {
  DONE: 'success',
  MISSED: 'warning',
  PLANNED: 'neutral',
}
const hourOf = (time: string) =>
  Number(time.slice(0, 2)) + Number(time.slice(3)) / 60
/** The height of one hour on a computer. */
const rem = 3

/** A day at a time on a phone, the whole week beside its hours on a computer. */
export function Timetable({
  week,
  api,
  editable,
  onChanged,
  locale,
  c,
}: {
  week: Week
  api: WeekApi
  editable: boolean
  onChanged: () => void
  locale: string
  c: WeekCopy
}) {
  const today = week.now.slice(0, 10)
  const [chosen, setChosen] = useState(
    Math.max(
      week.days.findIndex((day) => day.date === today),
      0,
    ),
  )
  const [open, setOpen] = useState<SlotInput & { id?: string }>()
  /** Its time is over this week, so what was saved is not to be seen yet. */
  const [later, setLater] = useState(false)
  const day = week.days[chosen]!
  const add = (weekday: number) =>
    setOpen({
      kind: 'STUDY',
      title: '',
      days: [weekday],
      starts_at: '19:00',
      ends_at: '19:30',
    })
  const slots = week.days.flatMap((item) => item.slots)
  /** From an hour before the first entry, and never less than eight hours. */
  const from = Math.min(
    slots.length ? 16 : 14,
    ...slots.map((s) => Math.floor(hourOf(s.starts_at)) - 1),
  )
  const to = Math.max(
    from + 8,
    ...slots.map((s) => Math.ceil(hourOf(s.ends_at))),
  )
  const name = (date: string, weekday: 'long' | 'short') =>
    shortDate(locale, date, weekday).split(',')[0]!
  const time = (slot: Slot) => `${slot.starts_at} – ${slot.ends_at}`
  return (
    <div className="space-y-4">
      {open && (
        <SlotDialog
          api={api}
          slot={open}
          onDone={(saved) => {
            setOpen(undefined)
            setLater(
              Boolean(
                saved?.days.every(
                  (item) =>
                    `${week.days[item - 1]!.date}T${saved.ends_at}` <= week.now,
                ),
              ),
            )
            onChanged()
          }}
          onClose={() => setOpen(undefined)}
          locale={locale}
          c={c}
        />
      )}
      {later && <Alert tone="success">{c.fromNextWeek}</Alert>}
      {slots.length === 0 && (
        <EmptyState title={c.emptyWeek}>
          {editable && c.emptyWeekText}
        </EmptyState>
      )}
      <div className="space-y-4 lg:hidden">
        <ol className="grid grid-cols-7 gap-1">
          {week.days.map((item, index) => (
            <li key={item.date}>
              <button
                type="button"
                aria-pressed={index === chosen}
                aria-label={[
                  shortDate(locale, item.date, 'long'),
                  ...(item.date === today ? [c.today] : []),
                  ...(item.studied ? [c.studied] : []),
                ].join(', ')}
                className={`flex min-h-16 w-full flex-col items-center justify-center gap-0.5 rounded-xl ${focusRing} ${index === chosen ? 'bg-action text-on-action' : 'text-ink-soft hover:bg-hover'}`}
                onClick={() => setChosen(index)}
              >
                <span className="text-sm">{name(item.date, 'short')}</span>
                <span
                  className={`text-lg leading-6 font-semibold ${index === chosen ? '' : item.date === today ? 'text-action-hover' : 'text-ink'}`}
                >
                  {Number(item.date.slice(8))}
                </span>
                <span className="flex h-3 items-center">
                  {item.studied ? (
                    <Icon name="check" className="size-3" />
                  ) : (
                    item.slots.some((slot) => slot.kind === 'STUDY') && (
                      <span className="size-1.5 rounded-full bg-current" />
                    )
                  )}
                </span>
              </button>
            </li>
          ))}
        </ol>
        <div className="flex min-h-11 items-center justify-between gap-3">
          <h3 className="text-lg font-semibold">
            {shortDate(locale, day.date, 'long')}
          </h3>
          {editable && (
            <Button kind="soft" icon="plus" onClick={() => add(chosen + 1)}>
              {c.add}
            </Button>
          )}
        </div>
        {day.slots.length ? (
          <List>
            {day.slots.map((slot) => (
              <Row
                key={slot.id}
                lead={
                  <span
                    aria-hidden="true"
                    className={`h-10 w-1 shrink-0 rounded-full ${slot.kind === 'STUDY' ? 'bg-action' : 'bg-line'}`}
                  />
                }
                title={slot.title}
                note={time(slot)}
                end={
                  slot.state &&
                  slot.state !== 'PLANNED' && (
                    <Badge plain tone={tones[slot.state]}>
                      {c[slot.state]}
                    </Badge>
                  )
                }
                label={editable ? c.open(slot.title) : undefined}
                onClick={editable ? () => setOpen(slot) : undefined}
              />
            ))}
          </List>
        ) : (
          slots.length > 0 && <p className="text-ink-soft">{c.emptyDay}</p>
        )}
      </div>
      <div className="hidden overflow-hidden rounded-2xl border border-line-soft bg-surface lg:block">
        <div className="grid grid-cols-[3.5rem_repeat(7,minmax(0,1fr))]">
          <span className="border-b border-line-soft" />
          {week.days.map((item, index) => (
            <div
              key={item.date}
              className="flex min-h-14 items-center justify-between gap-1 border-b border-l border-line-soft py-1 pr-1 pl-3"
            >
              <h3
                className={`leading-tight whitespace-nowrap ${item.date === today ? 'text-action-hover' : ''}`}
              >
                <span className="block text-sm font-normal">
                  {name(item.date, 'short')}{' '}
                </span>
                <span className="text-lg font-semibold">
                  {Number(item.date.slice(8))}
                </span>
                {item.date === today && (
                  <span className="sr-only">, {c.today}</span>
                )}
                {item.studied && (
                  <>
                    <Icon
                      name="check"
                      className="ml-1 inline size-4 text-success"
                    />
                    <span className="sr-only">, {c.studied}</span>
                  </>
                )}
              </h3>
              {editable && (
                <button
                  type="button"
                  aria-label={`${c.add}: ${name(item.date, 'long')}`}
                  className={`grid size-9 place-items-center rounded-lg text-ink-soft hover:bg-hover hover:text-ink ${focusRing}`}
                  onClick={() => add(index + 1)}
                >
                  <Icon name="plus" className="size-4" />
                </button>
              )}
            </div>
          ))}
          <div aria-hidden="true" style={{ height: `${(to - from) * rem}rem` }}>
            {Array.from({ length: to - from }, (_, index) => (
              <p
                key={index}
                className="pr-2 text-right text-sm text-ink-soft tabular-nums"
                style={{ height: `${rem}rem` }}
              >
                {from + index}:00
              </p>
            ))}
          </div>
          {week.days.map((item) => (
            <ul
              key={item.date}
              className={`relative border-l border-line-soft ${item.date === today ? 'bg-action/5' : ''}`}
              style={{
                backgroundImage:
                  'linear-gradient(var(--color-line-soft) 1px, transparent 1px)',
                backgroundSize: `100% ${rem}rem`,
              }}
            >
              {item.slots.map((slot) => {
                const Tag = editable ? 'button' : 'div'
                const length = hourOf(slot.ends_at) - hourOf(slot.starts_at)
                return (
                  <li
                    key={slot.id}
                    className="absolute inset-x-0.5"
                    style={{
                      top: `${(hourOf(slot.starts_at) - from) * rem}rem`,
                      height: `${Math.max(length, 0.5) * rem}rem`,
                    }}
                  >
                    <Tag
                      {...(editable && {
                        type: 'button' as const,
                        'aria-label': `${c.open(slot.title)}, ${time(slot)}${slot.state ? `, ${c[slot.state]}` : ''}`,
                        onClick: () => setOpen(slot),
                      })}
                      title={`${slot.title}, ${time(slot)}`}
                      className={`flex size-full flex-col overflow-hidden rounded-lg border-l-3 px-1.5 py-0.5 text-left text-sm leading-tight ${focusRing} ${slot.kind === 'STUDY' ? 'border-action bg-brand-subtle text-action-hover' : 'border-line bg-hover text-ink-soft'}`}
                    >
                      <span className="flex items-center gap-1 font-semibold">
                        <span className="truncate">{slot.title}</span>
                        {length >= 0.75 && slot.state === 'DONE' && (
                          <Icon name="check" className="size-3.5" />
                        )}
                      </span>
                      {length >= 0.75 && (
                        <span className="truncate tabular-nums">
                          {time(slot)}
                        </span>
                      )}
                    </Tag>
                  </li>
                )
              })}
            </ul>
          ))}
        </div>
      </div>
    </div>
  )
}
