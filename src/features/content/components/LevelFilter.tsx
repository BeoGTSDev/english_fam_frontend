import { Select } from '../../../shared/ui/Select'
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
      <Select
        hideLabel
        label={c.level}
        options={Array.from({ length: 13 }, (_, index) => ({
          value: String(index),
          text: index ? `${c.level} ${index}` : c.allLevels,
        }))}
        value={String(level)}
        onChange={(value) => onLevel(Number(value))}
      />
      <Select
        hideLabel
        label={c.show}
        options={[
          { value: 'waiting', text: c.waiting },
          { value: 'all', text: c.everything },
        ]}
        value={waitingOnly ? 'waiting' : 'all'}
        onChange={(value) => onWaitingOnly(value === 'waiting')}
      />
    </>
  )
}
