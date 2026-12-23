import { useState } from 'react'
import type { AppLanguage } from '../../../shared/i18n/language'
import { Meter } from '../../../shared/ui/Meter'
import { Badge, Card, Field, fieldClass } from '../../../shared/ui/ui'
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
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold">{c.coverageTitle}</h3>
          <p className="mt-1 text-ink-soft">{c.coverageIntro}</p>
        </div>
        {shown && (
          <Field label={c.gradeLabel}>
            <select
              className={fieldClass}
              value={shown.number}
              onChange={(event) => setChosen(Number(event.target.value))}
            >
              {coverage.grades.map((item) => (
                <option key={item.number} value={item.number}>
                  {c.grade(item.number)}
                  {item.number === coverage.grade ? ` (${c.current})` : ''}
                </option>
              ))}
            </select>
          </Field>
        )}
      </div>
      <Card>
        {shown ? (
          <>
            <Meter label={c.covered} value={shown.mastered} max={shown.total} />
            <ul className="mt-4 divide-y divide-line-soft">
              {shown.outcomes.map((outcome) => (
                <li
                  key={outcome.code}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 last:pb-0"
                >
                  <p className="min-w-0 basis-64 grow">
                    {outcome.statement[language]}
                  </p>
                  <Badge tone={tone[outcome.status]}>
                    {outcome.status === 'NOT_STARTED' &&
                    !outcome.lessonAvailable
                      ? c.soon
                      : c.outcome[outcome.status]}
                  </Badge>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-ink-soft">{c.noCoverage}</p>
        )}
      </Card>
    </section>
  )
}
