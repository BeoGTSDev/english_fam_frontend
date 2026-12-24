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
      className="my-4 rounded-xl border border-amber-300 bg-amber-50 p-4"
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
  c,
}: {
  result: AssessmentResult
  c: AssessmentCopy
}) {
  return (
    <section aria-label={c.result} className="space-y-4">
      <h2 className="text-2xl font-semibold">{c.result}</h2>
      <p role="status" className="font-semibold">
        {label(result.status, c)}
      </p>
      <p>{result.ability_verified ? c.ready : c.unverified}</p>
      {result.timed_out && <p>{c.timeout}</p>}
      <details>
        <summary className="cursor-pointer text-sm text-slate-600">
          {c.reference}
        </summary>
        <p className="mt-2 break-all font-mono text-sm">{result.session_id}</p>
      </details>
      {!result.domains.length ? (
        <p>{c.noDomain}</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {result.domains.map((d) => (
            <li
              key={d.domain}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <h3 className="font-semibold">
                {(
                  {
                    VOCABULARY: c.vocabulary,
                    GRAMMAR: c.grammar,
                    READING: c.reading,
                    LISTENING: c.listening,
                    PRONUNCIATION: c.pronunciation,
                    SPEAKING: c.speaking,
                    WRITING: c.writing,
                  } as Record<string, string>
                )[d.domain] ?? d.domain}
              </h3>
              <dl className="mt-3 space-y-2">
                <div>
                  <dt className="text-sm text-slate-600">{c.level}</dt>
                  <dd>
                    {d.difficulty_level ?? '—'}{' '}
                    {d.ability_band ? `· ${d.ability_band}` : ''}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-600">{c.score}</dt>
                  <dd>
                    {d.raw_score} / {d.answered_count}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-slate-600">{c.confidence}</dt>
                  <dd>
                    {d.confidence_status === 'HIGH'
                      ? c.high
                      : d.confidence_status === 'MEDIUM'
                        ? c.medium
                        : c.low}
                  </dd>
                </div>
              </dl>
              {!d.coverage_complete && (
                <p className="mt-3 text-sm text-amber-800">{c.coverage}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
