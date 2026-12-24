import { List, Row } from '../../../shared/ui/List'
import { Alert } from '../../../shared/ui/ui'
import type { AssessmentCopy } from '../assessment.copy'
import type { AssessmentResult, DomainResult } from '../assessment.types'

export function ErrorNotice({
  error,
  c,
}: {
  error: string
  c: AssessmentCopy
}) {
  return error ? (
    <Alert tone="danger">
      {error === 'forbidden' || error === 'unauthenticated'
        ? c.permission
        : error === 'conflict'
          ? c.conflict
          : c.error}
    </Alert>
  ) : null
}

export const hasLevel = (domain: DomainResult) =>
  domain.coverage_complete && domain.difficulty_level !== null

/** Only the skills that got a level: the others have nothing to tell. */
export function SkillLevels({
  result,
  c,
}: {
  result: AssessmentResult
  c: AssessmentCopy
}) {
  const domains = result.domains.filter(hasLevel)
  if (!domains.length) return null
  return (
    <List>
      {domains.map((d) => (
        <Row
          key={d.domain}
          title={c.skills[d.domain] ?? d.domain}
          note={`${c.score(d.raw_score, d.answered_count)} · ${c.confidence[d.confidence_status]}`}
          end={
            <span className="shrink-0 text-right">
              <span className="block font-semibold">
                {c.level} {d.difficulty_level}
              </span>
              <span className="block text-sm text-ink-soft">
                {d.ability_band}
              </span>
            </span>
          }
        />
      ))}
    </List>
  )
}
