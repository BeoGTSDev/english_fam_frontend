import { useEffect, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { languageOf } from '../../../shared/i18n/language'
import { Button } from '../../../shared/ui/ui'
import { assessmentCopy, type AssessmentCopy } from '../assessment.copy'
import { ErrorNotice, ResultSummary } from '../components/AssessmentParts'
import { useAssessmentReviewController } from '../hooks/useAssessmentController'

export function AssessmentReviewPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = assessmentCopy(locale)
  const state = useAssessmentReviewController(request),
    [reason, setReason] = useState(''),
    [reference, setReference] = useState('')
  useEffect(() => setReason(''), [state.detail?.session_id])
  return (
    <section
      className="space-y-5 rounded-2xl border border-line-soft bg-white p-5 shadow-card sm:p-8"
      aria-busy={state.busy}
    >
      <h2 className="text-2xl font-bold tracking-tight">{c.reviewTitle}</h2>
      <p>{c.reviewWarning}</p>
      <ErrorNotice error={state.error} c={c} />
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          void state.open(reference.trim())
        }}
      >
        <label className="min-w-0 grow space-y-2">
          <span className="block text-sm font-medium">{c.reference}</span>
          <input
            className="w-full rounded-xl border border-line p-3"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            required
            pattern="[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}"
            disabled={state.busy}
          />
        </label>
        <Button type="submit" kind="secondary" disabled={state.busy}>
          {c.open}
        </Button>
      </form>
      {state.busy && <p role="status">{c.working}</p>}
      <Button
        kind="secondary"
        disabled={state.busy}
        onClick={() => void state.refresh()}
      >
        {c.refreshQueue}
      </Button>
      {!state.items.length && !state.busy && !state.error && <p>{c.empty}</p>}
      <ul className="space-y-3">
        {state.items.map((item) => (
          <li
            key={item.session_id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line-soft p-4"
          >
            <span>{item.student_name}</span>
            <Button
              kind="secondary"
              disabled={state.busy || !!state.pending}
              onClick={() => void state.open(item.session_id)}
            >
              {c.open}
            </Button>
          </li>
        ))}
      </ul>
      {state.cursor && (
        <Button
          kind="secondary"
          disabled={state.busy}
          onClick={() => void state.more()}
        >
          {c.more}
        </Button>
      )}
      {state.detail && (
        <div className="space-y-4 border-t border-line-soft pt-6">
          <p className="font-semibold">
            {c.student}: {state.detail.student_name}
          </p>
          <ResultSummary result={state.detail} c={c} />
          <p>
            {c.eventCount}: {state.detail.events.length}
          </p>
          <p>
            {c.integrityScore}: {state.detail.integrity_score} / 100
          </p>
          <details>
            <summary className="cursor-pointer font-medium">
              {c.history}
            </summary>
            <ol className="mt-3 space-y-3">
              {state.detail.reviews.map((review, index) => (
                <li
                  key={`${review.created_at}-${index}`}
                  className="rounded-lg bg-slate-50 p-3 text-sm"
                >
                  <p className="font-medium">
                    {review.action === 'verify'
                      ? c.verify
                      : review.action === 'invalidate'
                        ? c.invalidate
                        : c.authorize}{' '}
                    · {review.reviewer_name}
                  </p>
                  <time dateTime={review.created_at}>
                    {new Date(review.created_at).toLocaleString(
                      languageOf(locale) === 'vi' ? 'vi-VN' : 'en-GB',
                    )}
                  </time>
                  <p className="mt-2 whitespace-pre-wrap">{review.reason}</p>
                </li>
              ))}
            </ol>
          </details>
          <details>
            <summary className="cursor-pointer font-medium">
              {c.eventCount}
            </summary>
            <ul className="mt-3 space-y-2">
              {state.detail.events.map((event, index) => (
                <li
                  key={`${event.event_type}-${event.received_at}-${index}`}
                  className="rounded-lg bg-slate-50 p-3 text-sm"
                >
                  <span>
                    {c.events[
                      event.event_type as keyof AssessmentCopy['events']
                    ] ?? c.eventCount}
                  </span>
                  <time className="ml-2" dateTime={event.received_at}>
                    {new Date(event.received_at).toLocaleString(
                      languageOf(locale) === 'vi' ? 'vi-VN' : 'en-GB',
                    )}
                  </time>
                  {!event.scorable && (
                    <span className="ml-2">· {c.excluded}</span>
                  )}
                </li>
              ))}
            </ul>
          </details>
          <Button
            kind="secondary"
            disabled={state.busy}
            onClick={() => void state.open(state.detail!.session_id)}
          >
            {c.retry}
          </Button>
          <label className="block space-y-2">
            <span className="font-medium">{c.reason}</span>
            <textarea
              value={state.pending?.reason ?? reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={1000}
              disabled={state.busy || !!state.pending}
              rows={3}
              className="block w-full rounded-xl border border-line p-3 focus-visible:outline-2 focus-visible:outline-action"
            />
          </label>
          <div className="flex flex-wrap gap-3">
            {state.pending ? (
              <Button
                disabled={state.busy}
                onClick={() =>
                  void state.review(
                    state.pending!.action,
                    state.pending!.reason,
                  )
                }
              >
                {c.saveRetry}
              </Button>
            ) : (
              <>
                <Button
                  disabled={
                    state.busy ||
                    !reason.trim() ||
                    state.detail.status !== 'FLAGGED_FOR_REVIEW' ||
                    state.detail.domains.some((d) => !d.coverage_complete)
                  }
                  onClick={() => void state.review('verify', reason.trim())}
                >
                  {c.verify}
                </Button>
                <Button
                  kind="secondary"
                  disabled={
                    state.busy ||
                    !reason.trim() ||
                    state.detail.status !== 'FLAGGED_FOR_REVIEW'
                  }
                  onClick={() => void state.review('invalidate', reason.trim())}
                >
                  {c.invalidate}
                </Button>
                <Button
                  kind="secondary"
                  disabled={
                    state.busy ||
                    !reason.trim() ||
                    !['FLAGGED_FOR_REVIEW', 'INVALIDATED'].includes(
                      state.detail.status,
                    )
                  }
                  onClick={() =>
                    void state.review('authorize-retest', reason.trim())
                  }
                >
                  {c.authorize}
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
