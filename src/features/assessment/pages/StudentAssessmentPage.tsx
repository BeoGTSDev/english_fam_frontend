import { useEffect, useRef, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { languageOf } from '../../../shared/i18n/language'
import { optionOf, type GivenAnswer } from '../../../shared/question/answer'
import { OpenAnswer } from '../../../shared/ui/OpenAnswer'
import { Listen } from '../../../shared/ui/Speak'
import { Button, buttonClass, Card, PageHeader } from '../../../shared/ui/ui'
import { assessmentCopy } from '../assessment.copy'
import { ErrorNotice, SkillLevels } from '../components/AssessmentParts'
import { useAssessmentController } from '../hooks/useAssessmentController'

const soundCheck = { text: 'Hello! Can you hear me?', rate: 0.9 }

export function StudentAssessmentPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = assessmentCopy(locale)
  const state = useAssessmentController(request),
    [answer, setAnswer] = useState<GivenAnswer | null>(null),
    [trial, setTrial] = useState<GivenAnswer | null>(null),
    heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    setAnswer(null)
    heading.current?.focus()
  }, [state.item?.exam_question_id])
  const minutes =
    state.remaining === null
      ? '—'
      : `${Math.floor(state.remaining / 60)}:${String(state.remaining % 60).padStart(2, '0')}`
  const { result } = state
  return (
    <div className="space-y-5" aria-busy={state.busy}>
      {!state.item && <PageHeader title={result ? c.result : c.title} />}
      <ErrorNotice error={state.error} c={c} />
      {state.busy && <p role="status">{c.working}</p>}
      {result ? (
        <>
          <p role="status">
            {c.states[result.status] ?? c.states.other}
            {result.timed_out &&
              result.status !== 'RETEST_REQUIRED' &&
              ` ${c.timeout}`}
          </p>
          <SkillLevels result={result} c={c} />
          {result.status === 'RETEST_REQUIRED' ? (
            <Button
              className="w-full sm:w-auto"
              disabled={state.busy}
              onClick={() => void state.start()}
            >
              {c.startAgain}
            </Button>
          ) : result.status === 'VERIFIED' ? (
            <a href="#/path" className={`${buttonClass()} w-full sm:w-auto`}>
              {c.toPath}
            </a>
          ) : (
            <Button
              kind="soft"
              disabled={state.busy}
              onClick={() => void state.resume()}
            >
              {c.refresh}
            </Button>
          )}
        </>
      ) : state.item ? (
        <Card>
          <div className="mb-5 flex items-center justify-between gap-3 text-ink-soft">
            <h2 tabIndex={-1} ref={heading} className="outline-none">
              {c.title} · {c.question} {state.item.sequence_no}
            </h2>
            <p className="tabular-nums">
              {c.remaining} {minutes}
            </p>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              const given = state.pending?.answer ?? answer
              if (given) void state.submit(given)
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
              <legend className="mb-5 text-[22px] leading-snug font-semibold whitespace-pre-wrap">
                {state.item.prompt.text}
              </legend>
              {state.item.prompt.listen && (
                <Listen
                  script={state.item.prompt.listen}
                  language={languageOf(locale)}
                />
              )}
              {state.item.prompt.open ? (
                <OpenAnswer
                  key={state.item.exam_question_id}
                  id={state.item.exam_question_id}
                  open={state.item.prompt.open}
                  value={state.pending?.answer ?? answer}
                  onChange={setAnswer}
                  disabled={state.busy || !!state.pending}
                  language={languageOf(locale)}
                />
              ) : (
                <p className="text-sm text-ink-soft">{c.choose}</p>
              )}
              {state.item.options.map((o) => (
                <label
                  key={o.option_key}
                  className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-4 has-checked:border-action has-checked:bg-brand-subtle"
                >
                  <input
                    type="radio"
                    name="assessment-option"
                    value={o.option_key}
                    checked={
                      optionOf(state.pending?.answer ?? answer) === o.option_key
                    }
                    onChange={() => setAnswer({ option_key: o.option_key })}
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
                className="w-full sm:w-auto"
                disabled={
                  state.busy ||
                  (!answer && !state.pending) ||
                  state.remaining === 0
                }
              >
                {state.pending ? c.retryAnswer : c.answer}
              </Button>
              {(state.error || state.pending || state.remaining === 0) && (
                <Button
                  kind="secondary"
                  disabled={state.busy}
                  onClick={() => void state.resume()}
                >
                  {c.retry}
                </Button>
              )}
            </div>
          </form>
        </Card>
      ) : state.current.excused ? (
        <>
          <p>{c.excused}</p>
          <a href="#/path" className={`${buttonClass()} w-full sm:w-auto`}>
            {c.toPath}
          </a>
        </>
      ) : (
        <Card className="space-y-5">
          <p>{c.intro}</p>
          <div className="space-y-3 rounded-xl bg-brand-subtle p-4">
            <p>{c.sound}</p>
            <Listen script={soundCheck} language={languageOf(locale)} />
          </div>
          <div className="space-y-3 rounded-xl bg-brand-subtle p-4">
            <p>{c.microphone}</p>
            <OpenAnswer
              id="microphone-check"
              open={{ kind: 'speak', words: 'I am ready.' }}
              value={trial}
              onChange={setTrial}
              disabled={state.busy}
              language={languageOf(locale)}
            />
          </div>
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
            className="w-full sm:w-auto"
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
                ? c.startAgain
                : c.start}
          </Button>
          {document.fullscreenEnabled && (
            <Button
              kind="secondary"
              className="w-full sm:ml-3 sm:w-auto"
              onClick={() =>
                void document.documentElement
                  .requestFullscreen()
                  .catch(() => {})
              }
            >
              {c.fullscreen}
            </Button>
          )}
        </Card>
      )}
    </div>
  )
}
