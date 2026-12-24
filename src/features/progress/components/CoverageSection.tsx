import { useState } from 'react'
import type { AppLanguage } from '../../../shared/i18n/language'
import { List, Row } from '../../../shared/ui/List'
import { Select } from '../../../shared/ui/Select'
import { Badge } from '../../../shared/ui/ui'
import type { ProgressCopy } from '../progress.copy'
import type { Coverage } from '../progress.types'
import { Fold } from './Fold'

const tone = {
  MASTERED: 'success',
  IN_PROGRESS: 'neutral',
  NOT_STARTED: 'neutral',
} as const

export function CoverageSection({
  coverage,
  language,
  c,
}: {
  coverage: Coverage
  language: AppLanguage
  c: ProgressCopy
}) {
  const [chosen, setChosen] = useState<string | null>(coverage.grade)
  const shown =
    coverage.grades.find((item) => `GRADE_${item.number}` === chosen) ??
    coverage.grades[0]
  if (!shown) return null
  return (
    <Fold
      title={c.coverageTitle}
      note={`${c.covered}: ${shown.mastered}/${shown.total}`}
    >
      <div className="w-44">
        <Select
          hideLabel
          label={c.gradeLabel}
          options={coverage.grades.map((item) => ({
            value: String(item.number),
            text: c.grade(item.number),
          }))}
          value={String(shown.number)}
          onChange={(value) => setChosen(`GRADE_${value}`)}
        />
      </div>
      <List>
        {shown.outcomes.map((outcome) => (
          <Row
            key={outcome.code}
            title={outcome.statement[language]}
            end={
              <Badge tone={tone[outcome.status]}>
                {outcome.status === 'NOT_STARTED' && !outcome.lessonAvailable
                  ? c.soon
                  : c.outcome[outcome.status]}
              </Badge>
            }
          />
        ))}
      </List>
    </Fold>
  )
}
