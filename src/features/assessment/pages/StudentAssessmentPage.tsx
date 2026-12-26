import { useEffect, useRef, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { timeLeft } from '../../../shared/hooks/useCountdown'
import { languageOf } from '../../../shared/i18n/language'
import { optionOf, type GivenAnswer } from '../../../shared/question/answer'
import { Choices } from '../../../shared/ui/Choices'
import { OpenAnswer } from '../../../shared/ui/OpenAnswer'
import { Listen } from '../../../shared/ui/Speak'
import {
  Button,
  buttonClass,
  Card,
  EmptyState,
  PageHeader,
} from '../../../shared/ui/ui'
import { assessmentCopy } from '../assessment.copy'
import { ErrorNotice, SkillLevels } from '../components/AssessmentParts'
import { SharingStep } from '../components/SharingStep'
import { useAssessmentController } from '../hooks/useAssessmentController'
import { onComputer, useSharing } from '../hooks/useSharing'

const soundCheck = { text: 'Hello! Can you hear me?', rate: 0.9 }

const enterFullscreen = () => {
  if (document.fullscreenEnabled)
    void document.documentElement.requestFullscreen().catch(() => {})
}
const isFull = () =>
  !document.fullscreenEnabled || document.fullscreenElement !== null
function useFullscreen() {
  const [full, setFull] = useState(isFull)
  useEffect(() => {
    const update = () => setFull(isFull())
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])
  return full
}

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
  const { remaining } = state
  const clock = remaining === null ? '—' : timeLeft(remaining, c.minutes)
  const { result } = state
  const full = useFullscreen()
  const sharing = useSharing(
    request,
    state.active ? state.current.session_id : null,
  )
  const { stop } = sharing
  useEffect(() => {
    if (!result) return
    stop()
    if (document.fullscreenElement)
      void document.exitFullscreen().catch(() => {})
  }, [result, stop])
  const retest = result?.status === 'RETEST_REQUIRED'
  const started =
    Boolean(state.current.session_id) &&
    state.current.status !== 'RETEST_REQUIRED'
  return (
    <div className="space-y-5" aria-busy={state.busy}>
      {!state.item && (
        <PageHeader title={retest ? c.again : result ? c.result : c.title} />
      )}
      <ErrorNotice error={state.error} c={c} />
      {state.busy && <p role="status">{c.working}</p>}
      {result && (
        <>
          <p role="status">
            {c.states[result.status] ?? c.states.other}
            {result.timed_out && !retest && ` ${c.timeout}`}
          </p>
          <SkillLevels result={result} c={c} />
          {retest ? null : result.status === 'VERIFIED' ? (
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
      )}
      {result && !retest ? null : state.item && !(sharing.on && full) ? (
        <Card className="space-y-4">
          <p className="font-semibold">
            {c.waiting} {c.remaining} {clock}.
          </p>
          {sharing.on ? (
            <Button onClick={enterFullscreen}>{c.fullscreen}</Button>
          ) : (
            <SharingStep sharing={sharing} c={c} />
          )}
        </Card>
      ) : state.item ? (
        <Card>
          <div className="mb-5 flex items-center justify-between gap-3 text-ink-soft">
            <h2 tabIndex={-1} ref={heading} className="outline-none">
              {c.title} · {c.question} {state.item.sequence_no}
            </h2>
            <p className="tabular-nums">
              {c.remaining} {clock}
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
              <Choices
                name="assessment-option"
                options={state.item.options.map((option) => ({
                  key: option.option_key,
                  text: option.text,
                }))}
                chosen={optionOf(state.pending?.answer ?? answer)}
                onChoose={(key) => setAnswer({ option_key: key })}
              />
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
      ) : !onComputer() ? (
        <EmptyState icon="lock" title={c.computer}>
          {c.computerText}
        </EmptyState>
      ) : (
        <Card className="space-y-5">
          <div>
            <p>{c.intro}</p>
            {!started && <p className="mt-1 font-semibold">{c.clock}</p>}
          </div>
          <div className="space-y-3 border-t border-line-soft pt-5">
            <p>{c.sound}</p>
            <Listen script={soundCheck} language={languageOf(locale)} />
          </div>
          <div className="space-y-3 border-y border-line-soft py-5">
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
          <div className="border-b border-line-soft pb-5">
            <SharingStep sharing={sharing} c={c} />
          </div>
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
            disabled={state.busy || !state.discovered || !sharing.on}
            onClick={() => {
              enterFullscreen()
              void (started ? state.resume() : state.start())
            }}
          >
            {started
              ? c.resume
              : state.current.status === 'RETEST_REQUIRED'
                ? c.startAgain
                : c.start}
          </Button>
          <p className="text-sm text-ink-soft">{c.retention}</p>
        </Card>
      )}
    </div>
  )
}
