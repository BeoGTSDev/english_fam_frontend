import { useEffect, useRef, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { Button, focusRing } from '../../../shared/ui/ui'
import { assessmentCopy } from '../assessment.copy'
import { ErrorNotice, ResultSummary } from '../components/AssessmentParts'
import { useAssessmentController } from '../hooks/useAssessmentController'

export function StudentAssessmentPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = assessmentCopy(locale)
  const state = useAssessmentController(request),
    [option, setOption] = useState(''),
    heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    setOption('')
    heading.current?.focus()
  }, [state.item?.exam_question_id])
  const minutes =
    state.remaining === null
      ? '—'
      : `${Math.floor(state.remaining / 60)}:${String(state.remaining % 60).padStart(2, '0')}`
  return (
    <section
      className="rounded-2xl border border-line-soft bg-white p-5 shadow-card sm:p-8"
      aria-busy={state.busy}
    >
      {!state.result && (
        <h2 className="text-2xl font-bold tracking-tight">{c.title}</h2>
      )}
      <ErrorNotice error={state.error} c={c} />
      {state.busy && (
        <p role="status" className="my-3">
          {c.working}
        </p>
      )}
      {state.result ? (
        <>
          <ResultSummary result={state.result} c={c} />
          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              kind="secondary"
              disabled={state.busy}
              onClick={() => void state.resume()}
            >
              {c.refresh}
            </Button>
            {state.result.status === 'RETEST_REQUIRED' && (
              <Button disabled={state.busy} onClick={() => void state.start()}>
                {c.retest}
              </Button>
            )}
          </div>
        </>
      ) : state.item ? (
        <>
          <div className="my-5 flex flex-wrap items-center justify-between gap-3">
            <h3 tabIndex={-1} ref={heading} className="text-lg font-semibold">
              {c.question} {state.item.sequence_no}
            </h3>
            <p className="font-mono">
              <span className="font-sans">{c.remaining}: </span>
              {minutes}
            </p>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (option || state.pending)
                void state.submit(state.pending?.option ?? option)
            }}
          >
            <fieldset
              disabled={state.busy || !!state.pending || state.remaining === 0}
              className="space-y-3"
              onCopy={(event) => {
                event.preventDefault()
                state.recordEvent('CLIPBOARD_COPY_ATTEMPT')
              }}
              onPaste={(event) => {
                event.preventDefault()
                state.recordEvent('CLIPBOARD_PASTE_ATTEMPT')
              }}
            >
              <legend className="mb-5 whitespace-pre-wrap text-lg">
                {state.item.prompt.text}
              </legend>
              <p className="text-sm text-ink-soft">{c.choose}</p>
              {state.item.options.map((o) => (
                <label
                  key={o.option_key}
                  className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-4 has-checked:border-action has-checked:bg-brand-subtle"
                >
                  <input
                    type="radio"
                    name="assessment-option"
                    value={o.option_key}
                    checked={(state.pending?.option ?? option) === o.option_key}
                    onChange={() => setOption(o.option_key)}
                    className="mt-1 size-4 accent-action"
                  />
                  <span className="whitespace-pre-wrap">{o.text}</span>
                </label>
              ))}
            </fieldset>
            {state.pending && !state.busy && (
              <p role="status" className="my-4">
                {c.pending}
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                type="submit"
                disabled={
                  state.busy ||
                  (!option && !state.pending) ||
                  state.remaining === 0
                }
              >
                {state.pending ? c.retryAnswer : c.answer}
              </Button>
              <Button
                kind="secondary"
                disabled={state.busy}
                onClick={() => void state.resume()}
              >
                {c.retry}
              </Button>
            </div>
          </form>
        </>
      ) : state.current.excused ? (
        <>
          <p className="mt-5">{c.excused}</p>
          <a
            href="#/path"
            className={`mt-4 inline-flex min-h-11 items-center rounded-lg font-semibold text-action hover:underline ${focusRing}`}
          >
            {c.toPath}
          </a>
        </>
      ) : (
        <div className="mt-5 space-y-5">
          <p>{c.intro}</p>
          <p className="text-sm text-ink-soft">{c.retention}</p>
          {state.error && (
            <Button
              kind="secondary"
              disabled={state.busy}
              onClick={() => void state.resume()}
            >
              {c.retry}
            </Button>
          )}
          <Button
            disabled={state.busy || !state.discovered}
            onClick={() =>
              void (state.current.session_id &&
              state.current.status !== 'RETEST_REQUIRED'
                ? state.resume()
                : state.start())
            }
          >
            {state.current.session_id &&
            state.current.status !== 'RETEST_REQUIRED'
              ? c.resume
              : state.current.status === 'RETEST_REQUIRED'
                ? c.retest
                : c.start}
          </Button>
          {document.fullscreenEnabled && (
            <Button
              kind="secondary"
              className="sm:ml-3"
              onClick={() =>
                void document.documentElement
                  .requestFullscreen()
                  .catch(() => {})
              }
            >
              {c.fullscreen}
            </Button>
          )}
        </div>
      )}
    </section>
  )
}
