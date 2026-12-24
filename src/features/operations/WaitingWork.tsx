import { List, Row } from '../../shared/ui/List'
import type { Health } from './operations-api'
import type { OperationsCopy, OperationsFormat } from './operations.copy'

/** Where each kind of waiting work is done. */
const places: Record<keyof Health['waiting'], string> = {
  results: '#/assessment-review',
  questions: '#/questions',
  lessons: '#/lessons',
  tasks: '#/lessons/tasks',
  words: '#/lessons/words',
  grades: '#/accounts',
}

/** What only the administrator can do, and how much of it there is. */
export function WaitingWork({
  waiting,
  plain,
  c,
  format,
}: {
  waiting: Health['waiting']
  plain?: boolean
  c: OperationsCopy
  format: OperationsFormat
}) {
  const kinds = (Object.keys(places) as (keyof typeof places)[]).filter(
    (kind) => waiting[kind] > 0,
  )
  return kinds.length ? (
    <List plain={plain}>
      {kinds.map((kind) => (
        <Row
          key={kind}
          href={places[kind]}
          title={c.tasks[kind]}
          end={
            <span className="font-semibold tabular-nums">
              {format.number(waiting[kind])}
            </span>
          }
        />
      ))}
    </List>
  ) : (
    <p className="text-ink-soft">{c.nothingToDo}</p>
  )
}
