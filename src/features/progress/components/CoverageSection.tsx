import { useState } from 'react'
import type { AppLanguage } from '../../../shared/i18n/language'
import { Meter } from '../../../shared/ui/Meter'
import { List, Row } from '../../../shared/ui/List'
import { Select } from '../../../shared/ui/Select'
import { Badge, Card } from '../../../shared/ui/ui'
import type { ProgressCopy } from '../progress.copy'
import type { Coverage } from '../progress.types'

const tone = {
  MASTERED: 'success',
  IN_PROGRESS: 'info',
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
  const [chosen, setChosen] = useState(coverage.grade)
  const shown =
    coverage.grades.find((item) => item.number === chosen) ?? coverage.grades[0]
  return (
    <section className="space-y-3">
      <h3 className="text-lg font-semibold">{c.coverageTitle}</h3>
      {shown ? (
        <>
          <Card className="space-y-4 p-4">
            <Select
              hideLabel
              label={c.gradeLabel}
              options={coverage.grades.map((item) => ({
                value: String(item.number),
                text: `${c.grade(item.number)}${item.number === coverage.grade ? ` (${c.current})` : ''}`,
              }))}
              value={String(shown.number)}
              onChange={(value) => setChosen(Number(value))}
            />
            <Meter label={c.covered} value={shown.mastered} max={shown.total} />
          </Card>
          <List>
            {shown.outcomes.map((outcome) => (
              <Row
                key={outcome.code}
                title={outcome.statement[language]}
                end={
                  <Badge tone={tone[outcome.status]}>
                    {outcome.status === 'NOT_STARTED' &&
                    !outcome.lessonAvailable
                      ? c.soon
                      : c.outcome[outcome.status]}
                  </Badge>
                }
              />
            ))}
          </List>
        </>
      ) : (
        <Card className="p-4">
          <p className="text-ink-soft">{c.noCoverage}</p>
        </Card>
      )}
    </section>
  )
}
