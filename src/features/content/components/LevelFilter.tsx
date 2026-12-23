import { Field, fieldClass } from '../../../shared/ui/ui'
import type { ContentCopy } from '../content.copy'

export function LevelFilter({
  level,
  onLevel,
  waitingOnly,
  onWaitingOnly,
  c,
}: {
  level: number
  onLevel: (level: number) => void
  waitingOnly: boolean
  onWaitingOnly: (value: boolean) => void
  c: ContentCopy
}) {
  return (
    <>
      <Field label={c.level}>
        <select
          className={fieldClass}
          value={level}
          onChange={(event) => onLevel(Number(event.target.value))}
        >
          <option value={0}>{c.allLevels}</option>
          {Array.from({ length: 12 }, (_, index) => (
            <option key={index} value={index + 1}>
              {c.level} {index + 1}
            </option>
          ))}
        </select>
      </Field>
      <Field label={c.show}>
        <select
          className={fieldClass}
          value={waitingOnly ? 'waiting' : 'all'}
          onChange={(event) => onWaitingOnly(event.target.value === 'waiting')}
        >
          <option value="waiting">{c.waiting}</option>
          <option value="all">{c.everything}</option>
        </select>
      </Field>
    </>
  )
}
