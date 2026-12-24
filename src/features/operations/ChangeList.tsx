import type { ReactNode } from 'react'
import { List, Row } from '../../shared/ui/List'
import type { ChangeGroup } from './operations-api'
import {
  changeTitle,
  personName,
  type OperationsCopy,
  type OperationsFormat,
} from './operations.copy'

/** They come in order of time, so each day is one piece. */
const byDay = (groups: ChangeGroup[]) =>
  groups.reduce<ChangeGroup[][]>((days, group) => {
    const last = days.at(-1)
    if (last?.[0]!.day === group.day) last.push(group)
    else days.push([group])
    return days
  }, [])

/** Its title says how many things were changed. */
const counted = (group: ChangeGroup, c: OperationsCopy) =>
  Boolean(c.actions[group.action]?.includes('{n}'))
/** One change to one person has already been said in its line. */
const opens = (group: ChangeGroup, c: OperationsCopy) =>
  group.items > 1 || counted(group, c)

/** What was changed, day by day, along one line of time. */
export function ChangeList({
  groups,
  open,
  c,
  format,
}: {
  groups: ChangeGroup[]
  /** Makes each line open; without it the list is only read. */
  open?: {
    id: string
    toggle: (id: string) => void
    render: (group: ChangeGroup) => ReactNode
  }
  c: OperationsCopy
  format: OperationsFormat
}) {
  return byDay(groups).map((changes) => (
    <section key={changes[0]!.day} className="mt-4 first:mt-0">
      <h4 className="text-sm font-semibold text-ink-soft">
        {format.dayName(changes[0]!.lastAt)}
      </h4>
      <List plain>
        {changes.map((group) => (
          <Row
            key={group.id}
            title={changeTitle(c, group)}
            note={
              <>
                {personName(c, group.actor)}
                {group.items > 1 &&
                  !counted(group, c) &&
                  ` · ${c.times(group.items)}`}
                {!group.succeeded && (
                  <span className="font-medium text-danger">
                    {' · '}
                    {c.failedMark}
                  </span>
                )}
              </>
            }
            end={
              <time
                dateTime={group.lastAt}
                className={`shrink-0 self-start text-sm leading-6 text-ink-soft tabular-nums ${open && !opens(group, c) ? 'mr-8' : ''}`}
              >
                {format.time(group.lastAt)}
              </time>
            }
            onClick={
              open && opens(group, c) ? () => open.toggle(group.id) : undefined
            }
            expanded={
              open && opens(group, c) ? open.id === group.id : undefined
            }
          >
            {open && open.id === group.id && open.render(group)}
          </Row>
        ))}
      </List>
    </section>
  ))
}
