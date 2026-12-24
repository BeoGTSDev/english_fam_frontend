import { List, Row } from '../../../shared/ui/List'
import { Badge, focusRing } from '../../../shared/ui/ui'
import type { AssessmentCopy } from '../assessment.copy'
import type { AssessmentResult, AssessmentStatus } from '../assessment.types'

export function label(status: AssessmentStatus, c: AssessmentCopy) {
  return status === 'VERIFIED'
    ? c.verified
    : status === 'FLAGGED_FOR_REVIEW'
      ? c.review
      : status === 'RETEST_REQUIRED'
        ? c.retest
        : status === 'SUBMITTED' || status === 'SCORED'
          ? c.submitted
          : c.invalid
}
export function ErrorNotice({
  error,
  c,
}: {
  error: string
  c: AssessmentCopy
}) {
  return error ? (
    <p
      role="alert"
      className="my-4 rounded-xl border border-warning bg-warning-soft p-4"
    >
      {error === 'forbidden' || error === 'unauthenticated'
        ? c.permission
        : error === 'conflict'
          ? c.conflict
          : c.error}
    </p>
  ) : null
}
export function ResultSummary({
  result,
  title,
  note,
  c,
}: {
  result: AssessmentResult
  title: string
  note?: string
  c: AssessmentCopy
}) {
  const skills: Record<string, string> = {
    VOCABULARY: c.vocabulary,
    GRAMMAR: c.grammar,
    READING: c.reading,
    LISTENING: c.listening,
    PRONUNCIATION: c.pronunciation,
    SPEAKING: c.speaking,
    WRITING: c.writing,
  }
  return (
    <section aria-label={title} className="space-y-3">
      <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{title}</h2>
      <p role="status">
        <Badge
          tone={
            result.status === 'VERIFIED'
              ? 'success'
              : result.status === 'INVALIDATED'
                ? 'warning'
                : 'info'
          }
        >
          {label(result.status, c)}
        </Badge>
      </p>
      {(note || result.timed_out) && (
        <p className="text-ink-soft">
          {[note, result.timed_out && c.timeout].filter(Boolean).join(' ')}
        </p>
      )}
      {result.domains.length ? (
        <List plain>
          {result.domains.map((d) => (
            <Row
              key={d.domain}
              title={skills[d.domain] ?? d.domain}
              note={
                d.coverage_complete
                  ? `${c.score(d.raw_score, d.answered_count)} · ${c.confidence[d.confidence_status]}`
                  : c.coverage
              }
              end={
                d.difficulty_level !== null &&
                d.coverage_complete && (
                  <span className="shrink-0 text-right">
                    <span className="block font-semibold">
                      {c.level} {d.difficulty_level}
                    </span>
                    <span className="block text-sm text-ink-soft">
                      {d.ability_band}
                    </span>
                  </span>
                )
              }
            />
          ))}
        </List>
      ) : (
        <p>{c.noDomain}</p>
      )}
      <details>
        <summary
          className={`inline-flex min-h-11 cursor-pointer items-center rounded-lg text-sm text-ink-soft ${focusRing}`}
        >
          {c.reference}
        </summary>
        <p className="break-all font-mono text-sm">{result.session_id}</p>
      </details>
    </section>
  )
}
