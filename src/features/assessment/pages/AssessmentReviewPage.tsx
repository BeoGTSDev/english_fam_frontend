import { dayFormat, languageOf } from '../../../shared/i18n/language'
import { gradeName } from '../../../shared/i18n/school-grade'
import { useEffect, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { Confirm } from '../../../shared/ui/Confirm'
import { List, Row } from '../../../shared/ui/List'
import {
  BackLink,
  Badge,
  Button,
  buttonClass,
  EmptyState,
  Field,
  fieldClass,
  PageHeader,
} from '../../../shared/ui/ui'
import { assessmentCopy } from '../assessment.copy'
import type { AssessmentReview } from '../assessment.types'
import {
  ErrorNotice,
  hasLevel,
  SkillLevels,
} from '../components/AssessmentParts'
import { LiveTests } from '../components/LiveTests'
import { useAssessmentReviewController } from '../hooks/useAssessmentController'

type Action = AssessmentReview['reviews'][number]['action']
const more = `${buttonClass('soft')} cursor-pointer list-none [&::-webkit-details-marker]:hidden`

export function AssessmentReviewPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = assessmentCopy(locale)
  const state = useAssessmentReviewController(request)
  const [reference, setReference] = useState('')
  const { detail } = state
  if (detail)
    return (
      <section
        aria-label={detail.student_name}
        className="max-w-2xl space-y-5"
        aria-busy={state.busy}
      >
        <BackLink
          href="#/assessment-review"
          text={c.back}
          onClick={state.close}
        />
        <PageHeader title={detail.student_name} />
        <ErrorNotice error={state.error} c={c} />
        <Case
          key={detail.session_id}
          detail={detail}
          state={state}
          c={c}
          locale={locale}
        />
      </section>
    )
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
            kind="soft"
            icon="repeat"
            disabled={state.busy}
            onClick={() => void state.refresh()}
          >
            {c.refreshQueue}
          </Button>
        }
      />
      <LiveTests request={request} locale={locale} c={c} />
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
              note={[
                item.school_grade &&
                  gradeName(item.school_grade, languageOf(locale)),
                item.submitted_at && dayFormat(locale)(item.submitted_at),
              ]
                .filter(Boolean)
                .join(' · ')}
              label={`${c.open}: ${item.student_name}`}
              disabled={state.busy}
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
      <details>
        <summary className={more}>{c.openByReference}</summary>
        <form
          className="mt-3 flex items-end gap-3"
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

/** One test: what it says, what speaks against it, and what to decide. */
function Case({
  detail,
  state,
  c,
  locale,
}: {
  detail: AssessmentReview
  state: ReturnType<typeof useAssessmentReviewController>
  c: ReturnType<typeof assessmentCopy>
  locale: string
}) {
  const [reason, setReason] = useState('')
  const [asking, setAsking] = useState(false)
  useEffect(() => {
    setReason('')
    setAsking(false)
  }, [detail.status])
  const known = detail.domains.filter(hasLevel).length
  const signs = detail.events.filter((event) => event.scorable).length
  const flagged = detail.status === 'FLAGGED_FOR_REVIEW'
  const all =
    known > 0 && detail.domains.every((item) => item.coverage_complete)
  const choices: Action[] = [
    ...(flagged && all ? (['verify'] as const) : []),
    ...(flagged || detail.status === 'INVALIDATED'
      ? (['authorize-retest'] as const)
      : []),
    ...(flagged ? (['invalidate'] as const) : []),
  ]
  const time = (at: string) =>
    new Date(at).toLocaleString(locale, {
      dateStyle: 'short',
      timeStyle: 'short',
    })
  const decide = (action: Action) => void state.review(action, reason.trim())
  return (
    <>
      {flagged && (
        <p className="font-medium">
          {c.advice[all ? 'accept' : known ? 'some' : 'none']}
        </p>
      )}
      <List>
        {!flagged && (
          <Row
            detail
            title={c.state}
            note={
              <Badge
                plain
                tone={detail.status === 'VERIFIED' ? 'success' : 'neutral'}
              >
                {c.adminStates[detail.status] ?? c.adminStates.other}
              </Badge>
            }
          />
        )}
        <Row
          detail
          title={c.levels}
          note={c.someLevels(known, detail.domains.length)}
        />
        <Row
          detail
          title={c.honesty}
          note={signs ? c.signs(signs, detail.integrity_score) : c.noSigns}
        />
        {detail.timed_out && <Row detail title={c.time} note={c.timeout} />}
      </List>
      <SkillLevels result={detail} c={c} />
      {state.pending ? (
        <Button
          disabled={state.busy}
          onClick={() =>
            void state.review(state.pending!.action, state.pending!.reason)
          }
        >
          {c.saveRetry}
        </Button>
      ) : (
        choices.length > 0 && (
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault()
              const { submitter } = event.nativeEvent as SubmitEvent
              const action = (submitter as HTMLButtonElement).value as Action
              if (!reason.trim()) return
              if (action === 'invalidate') setAsking(true)
              else decide(action)
            }}
          >
            <Field label={c.reason}>
              <textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                required
                maxLength={1000}
                disabled={state.busy}
                rows={2}
                className={fieldClass}
              />
            </Field>
            {asking ? (
              <Confirm
                danger
                question={c.confirmInvalidate}
                yes={c.choices.invalidate[0]!}
                no={c.cancel}
                busy={state.busy}
                onCancel={() => setAsking(false)}
                onConfirm={() => decide('invalidate')}
              />
            ) : (
              <ul className="space-y-4">
                {choices.map((action, index) => (
                  <li
                    key={action}
                    className={
                      action === 'invalidate'
                        ? 'border-t border-line pt-4'
                        : undefined
                    }
                  >
                    <Button
                      type="submit"
                      value={action}
                      kind={
                        action === 'invalidate'
                          ? 'danger'
                          : index === 0
                            ? 'primary'
                            : 'secondary'
                      }
                      className="w-full sm:w-auto sm:min-w-52"
                      disabled={state.busy}
                    >
                      {c.choices[action][0]}
                    </Button>
                    <p className="mt-1.5 text-sm text-ink-soft">
                      {c.choices[action][1]}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </form>
        )
      )}
      {detail.reviews.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-lg font-semibold">{c.history}</h3>
          <List>
            {detail.reviews.map((review) => (
              <Row
                key={review.created_at}
                title={c.choices[review.action][0]}
                note={`${review.reviewer_name} · ${time(review.created_at)} · ${review.reason}`}
              />
            ))}
          </List>
        </section>
      )}
      <details>
        <summary className={more}>{c.technical}</summary>
        <div className="mt-3 space-y-2 text-sm text-ink-soft">
          <p className="break-all">
            {c.reference}: {detail.session_id}
          </p>
          {detail.events.map((event, index) => (
            <p key={`${event.received_at}-${index}`}>
              {time(event.received_at)} ·{' '}
              {c.events[event.event_type as keyof typeof c.events] ??
                event.event_type}
            </p>
          ))}
        </div>
      </details>
    </>
  )
}
