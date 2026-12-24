import { useEffect, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { languageOf } from '../../../shared/i18n/language'
import { List, Row } from '../../../shared/ui/List'
import {
  Button,
  Card,
  EmptyState,
  Field,
  fieldClass,
  focusRing,
  PageHeader,
} from '../../../shared/ui/ui'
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
      aria-label={c.reviewTitle}
      className="space-y-4"
      aria-busy={state.busy}
    >
      <PageHeader
        title={c.reviewTitle}
        action={
          <Button
            kind="secondary"
            icon="repeat"
            disabled={state.busy}
            onClick={() => void state.refresh()}
          >
            {c.refreshQueue}
          </Button>
        }
      />
      <ErrorNotice error={state.error} c={c} />
      {state.busy && <p role="status">{c.working}</p>}
      {!state.items.length && !state.busy && !state.error && (
        <EmptyState icon="check" title={c.empty} />
      )}
      {state.items.length > 0 && (
        <List>
          {state.items.map((item) => (
            <Row
              key={item.session_id}
              title={item.student_name}
              label={`${c.open}: ${item.student_name}`}
              disabled={state.busy || !!state.pending}
              onClick={() => void state.open(item.session_id)}
            />
          ))}
        </List>
      )}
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
        <Card className="space-y-4">
          <ResultSummary
            result={state.detail}
            title={state.detail.student_name}
            c={c}
          />
          <p>
            {c.integrityScore}:{' '}
            <span className="font-semibold">
              {state.detail.integrity_score}/100
            </span>
          </p>
          {state.detail.reviews.length > 0 && (
            <details>
              <summary className="cursor-pointer font-medium">
                {c.history}
              </summary>
              <ol className="mt-3 space-y-3">
                {state.detail.reviews.map((review, index) => (
                  <li
                    key={`${review.created_at}-${index}`}
                    className="rounded-lg bg-canvas p-3 text-sm"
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
          )}
          {state.detail.events.length > 0 && (
            <details>
              <summary className="cursor-pointer font-medium">
                {c.eventCount}: {state.detail.events.length}
              </summary>
              <ul className="mt-3 space-y-2">
                {state.detail.events.map((event, index) => (
                  <li
                    key={`${event.event_type}-${event.received_at}-${index}`}
                    className="rounded-lg bg-canvas p-3 text-sm"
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
          )}
          {(state.error || state.pending) && (
            <Button
              kind="secondary"
              disabled={state.busy}
              onClick={() => void state.open(state.detail!.session_id)}
            >
              {c.retry}
            </Button>
          )}
          <p className="text-sm text-ink-soft">{c.reviewWarning}</p>
          <Field label={c.reason}>
            <textarea
              value={state.pending?.reason ?? reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={1000}
              disabled={state.busy || !!state.pending}
              rows={3}
              className={fieldClass}
            />
          </Field>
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
        </Card>
      )}
      <details>
        <summary
          className={`inline-flex min-h-11 cursor-pointer items-center rounded-lg text-sm text-ink-soft ${focusRing}`}
        >
          {c.openByReference}
        </summary>
        <form
          className="flex items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            void state.open(reference.trim())
          }}
        >
          <div className="min-w-0 grow">
            <Field label={c.reference}>
              <input
                className={fieldClass}
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                required
                pattern="[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}"
                disabled={state.busy}
              />
            </Field>
          </div>
          <Button type="submit" kind="secondary" disabled={state.busy}>
            {c.open}
          </Button>
        </form>
      </details>
    </section>
  )
}
