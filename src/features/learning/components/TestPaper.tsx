import { useCallback, useEffect, useRef, useState } from 'react'
import { timeLeft, useCountdown } from '../../../shared/hooks/useCountdown'
import type { AppLanguage } from '../../../shared/i18n/language'
import { Confirm } from '../../../shared/ui/Confirm'
import { Alert, Button, Card } from '../../../shared/ui/ui'
import type { LearningApi } from '../api/learning-api'
import { learningError, type LearningCopy } from '../learning.copy'
import type { Answers, PracticeTest } from '../learning.types'
import { ChoiceQuestion } from './ChoiceQuestion'
import { takeFocus } from './take-focus'

/** The whole paper on one page. Answers are kept on the server while the time runs. */
export function TestPaper({
  api,
  test,
  title,
  areas,
  onDone,
  language,
  c,
}: {
  api: (signal?: AbortSignal) => LearningApi
  test: PracticeTest
  title: string
  areas: Record<string, string>
  onDone: (test: PracticeTest) => void
  language: AppLanguage
  c: LearningCopy
}) {
  const [answers, setAnswers] = useState<Answers>(() =>
    Object.fromEntries(
      test.questions.flatMap(({ id, given }) =>
        // An emptied box is kept as empty text.
        given && !('typed' in given && !given.typed) ? [[id, given]] : [],
      ),
    ),
  )
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  /** Only what changed here, so another open page keeps its answers. */
  const unsaved = useRef<Answers>({})
  const shown = useRef(true)
  const [clock] = useState(() => ({
    anchor: performance.now(),
    duration: (test.secondsLeft ?? 0) * 1000,
  }))
  const seconds = useCountdown(clock)

  const save = useCallback(async () => {
    const sent = unsaved.current
    if (Object.keys(sent).length === 0) return
    try {
      const finished = await api().saveTest(test.id, sent)
      unsaved.current = Object.fromEntries(
        Object.entries(unsaved.current).filter(
          ([id, answer]) => sent[id] !== answer,
        ),
      )
      setError('')
      // Handed in from another page, or the time was over.
      if (finished) {
        const result = await api().test(test.id)
        if (shown.current) onDone(result)
      }
    } catch {
      // Sent again with the next answer, and once more at the end.
      setError(c.tests.unsaved)
    }
  }, [api, test.id, onDone, c])
  useEffect(() => {
    const timer = window.setTimeout(save, 1000)
    return () => window.clearTimeout(timer)
  }, [answers, save])
  useEffect(() => {
    shown.current = true
    return () => {
      shown.current = false
      void save()
    }
  }, [save])

  const finish = useCallback(async () => {
    setBusy(true)
    setError('')
    try {
      const result = await api().finishTest(test.id, unsaved.current)
      unsaved.current = {}
      onDone(result)
    } catch (failure) {
      setError(learningError(failure, c))
      setBusy(false)
    }
  }, [api, test.id, onDone, c])
  const over = seconds === 0
  const sentAtEnd = useRef(false)
  useEffect(() => {
    if (!over || sentAtEnd.current) return
    sentAtEnd.current = true
    void finish()
  }, [over, finish])

  const total = test.questions.length
  const left = test.questions.filter((item) => !answers[item.id]).length
  return (
    <form
      className="space-y-4 [&_:is(input,button)]:scroll-mb-28"
      onKeyDown={(event) => {
        // Enter in a text box is not the wish to hand in.
        if (event.key === 'Enter' && event.target instanceof HTMLInputElement)
          event.preventDefault()
      }}
      onSubmit={(event) => {
        event.preventDefault()
        if (left > 0 && !over) setAsking(true)
        else void finish()
      }}
    >
      <h3
        ref={takeFocus}
        tabIndex={-1}
        className="text-xl font-semibold outline-none"
      >
        {title}
      </h3>
      {test.questions.map((question, index) => (
        <div key={question.id} className="space-y-4">
          {question.domain !== test.questions[index - 1]?.domain && (
            <h4 className="pt-2 font-semibold text-ink-soft">
              {areas[question.domain] ?? question.domain}
            </h4>
          )}
          <Card>
            <ChoiceQuestion
              question={question}
              number={index + 1}
              selected={answers[question.id] ?? null}
              onSelect={(answer) => {
                const { [question.id]: _old, ...others } = answers
                unsaved.current = {
                  ...unsaved.current,
                  // An emptied box replaces what was typed before.
                  [question.id]: answer ?? { typed: '' },
                }
                setAnswers(
                  answer ? { ...others, [question.id]: answer } : others,
                )
              }}
              disabled={busy || over}
              language={language}
              c={c}
            />
          </Card>
        </div>
      ))}
      {/* The time stays in sight at the bottom of the screen. */}
      <div className="sticky bottom-0 z-10 -mx-4 space-y-3 border-t border-line-soft bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:mx-0 sm:rounded-t-2xl sm:border-x">
        {error && <Alert tone="danger">{error}</Alert>}
        {asking && !over ? (
          <Confirm
            question={c.tests.sure(left)}
            yes={c.tests.handIn}
            no={c.tests.goOn}
            busy={busy}
            onConfirm={() => void finish()}
            onCancel={() => setAsking(false)}
          />
        ) : (
          <div className="flex items-center justify-between gap-4">
            <p className="tabular-nums">
              <span
                className={`block font-semibold ${(seconds ?? 999) <= 60 ? 'text-danger' : ''}`}
              >
                {over
                  ? c.tests.over
                  : c.tests.time(timeLeft(seconds ?? 0, c.tests.minutes))}
              </span>
              <span className="text-sm text-ink-soft">
                {c.tests.answered(total - left, total)}
              </span>
            </p>
            <Button type="submit" disabled={busy}>
              {c.tests.handIn}
            </Button>
          </div>
        )}
      </div>
    </form>
  )
}
