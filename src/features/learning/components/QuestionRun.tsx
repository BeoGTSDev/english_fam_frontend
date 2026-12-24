import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { AppLanguage } from '../../../shared/i18n/language'
import type { GivenAnswer } from '../../../shared/question/answer'
import { Alert, Button, Card } from '../../../shared/ui/ui'
import { learningError, type LearningCopy } from '../learning.copy'
import type { Choice, Feedback } from '../learning.types'
import { ChoiceQuestion } from './ChoiceQuestion'
import { Score } from './Score'

/** Asks the questions one by one and shows the answer after each. */
export function QuestionRun({
  questions,
  answer,
  language,
  c,
  children,
}: {
  questions: Choice[]
  answer: (
    id: string,
    attemptId: string,
    given: GivenAnswer,
  ) => Promise<Feedback>
  language: AppLanguage
  c: LearningCopy
  /** The buttons below the final score. */
  children: (share: number) => ReactNode
}) {
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<GivenAnswer | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [correct, setCorrect] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const attempt = useRef<{ answer: string; id: string } | null>(null)
  const place = useRef<HTMLParagraphElement>(null)
  const next = useRef<HTMLDivElement>(null)
  const text = useRef<HTMLDivElement>(null)
  const question = questions[index]
  useEffect(() => {
    if (index > 0) place.current?.focus()
  }, [index])
  useEffect(() => {
    if (!feedback) return
    next.current?.querySelector('button')?.focus({ preventScroll: true })
    text.current?.scrollIntoView?.({ block: 'end', behavior: 'smooth' })
  }, [feedback])

  if (!question) {
    const share = correct / questions.length
    return (
      <Score
        title={
          share >= 0.8 ? c.run.great : share >= 0.5 ? c.run.good : c.run.more
        }
        correct={correct}
        total={questions.length}
        text={c.run.score}
      >
        {children(share)}
      </Score>
    )
  }
  const check = async (given: GivenAnswer) => {
    // The same answer keeps its id, so sending it again cannot count twice.
    const key = `${question.id}:${JSON.stringify(given)}`
    if (attempt.current?.answer !== key)
      attempt.current = { answer: key, id: crypto.randomUUID() }
    setBusy(true)
    setError('')
    try {
      const result = await answer(question.id, attempt.current.id, given)
      setFeedback(result)
      if (result.correct) setCorrect((value) => value + 1)
    } catch (failure) {
      setError(learningError(failure, c))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card>
      <p
        ref={place}
        tabIndex={-1}
        className="text-sm font-semibold text-ink-soft outline-none"
      >
        {c.run.progress(index + 1, questions.length)}
      </p>
      <div
        aria-hidden="true"
        className="mt-2 mb-6 h-2 overflow-hidden rounded-full bg-track"
      >
        <div
          className="h-full rounded-full bg-action transition-[width]"
          style={{
            width: `${((index + (feedback ? 1 : 0)) / questions.length) * 100}%`,
          }}
        />
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (selected && !busy && !feedback) void check(selected)
        }}
      >
        <div ref={text} aria-live="polite" className="live max-sm:scroll-mb-24">
          <ChoiceQuestion
            key={question.id}
            question={question}
            selected={selected}
            onSelect={setSelected}
            disabled={busy}
            feedback={feedback}
            language={language}
            c={c}
          />
        </div>
        {error && (
          <div className="mt-4">
            <Alert tone="danger">{error}</Alert>
          </div>
        )}
        <div
          ref={next}
          // On phones it stays in reach below a long question.
          className="mt-3 bg-surface py-3 max-sm:sticky max-sm:bottom-0 max-sm:-mb-4 max-sm:pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-0"
        >
          {feedback ? (
            <Button
              className="w-full sm:w-auto"
              onClick={() => {
                setFeedback(null)
                setSelected(null)
                setIndex(index + 1)
              }}
            >
              {index + 1 < questions.length ? c.run.next : c.run.finish}
            </Button>
          ) : (
            <Button
              type="submit"
              className="w-full sm:w-auto"
              disabled={!selected || busy}
            >
              {c.run.check}
            </Button>
          )}
        </div>
      </form>
    </Card>
  )
}
