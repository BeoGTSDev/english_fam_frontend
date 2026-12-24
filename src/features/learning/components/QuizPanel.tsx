import { useCallback, useRef, useState } from 'react'
import { useLoad } from '../../../shared/hooks/useLoad'
import type { GivenAnswer } from '../../../shared/question/answer'
import type { AppLanguage } from '../../../shared/i18n/language'
import { AppError } from '../../../shared/errors/app-error'
import {
  Alert,
  Button,
  Card,
  EmptyState,
  LoadFailed,
  Loading,
} from '../../../shared/ui/ui'
import type { LearningApi } from '../api/learning-api'
import { learningError, type LearningCopy } from '../learning.copy'
import type { QuizResult } from '../learning.types'
import { ChoiceQuestion } from './ChoiceQuestion'
import { Score } from './Score'

export function QuizPanel({
  api,
  sessionId,
  language,
  c,
}: {
  api: (signal?: AbortSignal) => LearningApi
  sessionId: string
  language: AppLanguage
  c: LearningCopy
}) {
  const quiz = useLoad(
    sessionId,
    useCallback(
      async (signal: AbortSignal) => {
        try {
          return await api(signal).quiz(sessionId)
        } catch (error) {
          if (error instanceof AppError && error.code === 'QUIZ_NOT_AVAILABLE')
            return null
          throw error
        }
      },
      [api, sessionId],
    ),
  )
  const [answers, setAnswers] = useState<Record<string, GivenAnswer>>({})
  const [result, setResult] = useState<QuizResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const sent = useRef<{ answers: string; id: string } | null>(null)
  const restart = () => {
    setAnswers({})
    setResult(null)
    setError('')
    quiz.reload()
  }

  if (quiz.failed)
    return (
      <LoadFailed message={c.failed} retry={c.retry} onRetry={quiz.reload} />
    )
  if (quiz.value === undefined) return <Loading label={c.loading} />
  if (quiz.value === null)
    return <EmptyState icon="clipboard" title={c.quiz.none} />
  const { kind, questions, last } = quiz.value
  const left = questions.filter((item) => !answers[item.id]).length

  const send = async () => {
    const key = JSON.stringify(
      questions.map((item) => answers[item.id] ?? null),
    )
    if (sent.current?.answers !== key)
      sent.current = { answers: key, id: crypto.randomUUID() }
    setBusy(true)
    setError('')
    try {
      setResult(await api().submitQuiz(sessionId, sent.current.id, answers))
      sent.current = null
      window.scrollTo({ top: 0 })
    } catch (failure) {
      if (failure instanceof AppError && failure.code === 'QUIZ_CHANGED') {
        restart()
        setError(c.quiz.changed)
      } else setError(learningError(failure, c))
    } finally {
      setBusy(false)
    }
  }

  if (result)
    return (
      <div className="space-y-6">
        <Score
          title={
            result.passed
              ? c.quiz.passed[result.kind]
              : c.quiz.failed[result.kind]
          }
          correct={result.correctCount}
          total={result.questionCount}
          text={c.run.score}
        >
          {result.passed && result.kind === 'QUIZ' && (
            <p className="w-full text-ink-soft">{c.quiz.tomorrow}</p>
          )}
          {!result.passed && (
            <Button kind="secondary" icon="repeat" onClick={restart}>
              {c.quiz.again}
            </Button>
          )}
          <Button
            onClick={() => {
              window.location.hash = '/path'
            }}
          >
            {c.lesson.back}
          </Button>
        </Score>
        <section className="space-y-4">
          <h3 className="text-xl font-semibold">{c.quiz.review}</h3>
          {questions.map((question, index) => (
            <Card key={question.id}>
              <ChoiceQuestion
                question={question}
                number={index + 1}
                selected={
                  question.open
                    ? (answers[question.id] ?? null)
                    : {
                        option_key:
                          result.feedback[question.id]?.selectedKey ?? '',
                      }
                }
                onSelect={() => {}}
                feedback={result.feedback[question.id]}
                language={language}
                c={c}
              />
            </Card>
          ))}
        </section>
      </div>
    )
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (left === 0 && !busy) void send()
      }}
    >
      <div>
        <h3 className="text-xl font-semibold">{c.quiz[kind]}</h3>
        <p className="mt-1 text-ink-soft">{c.quiz.intro[kind]}</p>
        {last && (
          <p className="mt-1 text-sm text-ink-soft">
            {c.quiz.last(last.correctCount, last.questionCount)}
          </p>
        )}
      </div>
      {questions.map((question, index) => (
        <Card key={question.id}>
          <ChoiceQuestion
            question={question}
            number={index + 1}
            selected={answers[question.id] ?? null}
            onSelect={(answer) =>
              setAnswers(({ [question.id]: _old, ...others }) =>
                answer ? { ...others, [question.id]: answer } : others,
              )
            }
            disabled={busy}
            language={language}
            c={c}
          />
        </Card>
      ))}
      {error && <Alert tone="danger">{error}</Alert>}
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={left > 0 || busy}>
          {c.quiz.send}
        </Button>
        {left > 0 && (
          <p role="status" className="text-ink-soft">
            {c.quiz.left(left)}
          </p>
        )}
      </div>
    </form>
  )
}
