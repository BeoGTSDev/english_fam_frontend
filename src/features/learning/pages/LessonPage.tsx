import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { Icon } from '../../../shared/ui/Icon'
import {
  Alert,
  Button,
  EmptyState,
  focusRing,
  LoadFailed,
  Loading,
} from '../../../shared/ui/ui'
import { LessonBody } from '../../content'
import { createLearningApi, type LearningApi } from '../api/learning-api'
import { QuestionRun } from '../components/QuestionRun'
import { QuizPanel } from '../components/QuizPanel'
import {
  learningCopy,
  learningError,
  type LearningCopy,
} from '../learning.copy'

const parts = ['', 'practice', 'quiz'] as const

function PracticePanel({
  api,
  sessionId,
  locale,
  c,
}: {
  api: (signal?: AbortSignal) => LearningApi
  sessionId: string
  locale: string
  c: LearningCopy
}) {
  const [round, setRound] = useState(0)
  const practice = useLoad(
    sessionId,
    useCallback(
      (signal: AbortSignal) => api(signal).practice(sessionId),
      [api, sessionId],
    ),
  )
  const toQuiz = (
    <Button
      onClick={() => {
        window.location.hash = `/lesson/${sessionId}/quiz`
      }}
    >
      {c.lesson.toQuiz}
    </Button>
  )
  if (practice.failed)
    return (
      <LoadFailed
        message={c.failed}
        retry={c.retry}
        onRetry={practice.reload}
      />
    )
  if (!practice.value) return <Loading label={c.loading} />
  if (practice.value.length === 0)
    return (
      <EmptyState icon="list" title={c.lesson.noPractice}>
        <div className="mt-4">{toQuiz}</div>
      </EmptyState>
    )
  return (
    <QuestionRun
      key={round}
      questions={practice.value}
      answer={(id, attempt, option) =>
        api().answerPractice(sessionId, id, attempt, option)
      }
      language={languageOf(locale)}
      c={c}
    >
      {(share) => (
        <>
          <Button
            kind="secondary"
            icon="repeat"
            onClick={() => setRound((value) => value + 1)}
          >
            {c.run.again}
          </Button>
          {share < 0.5 ? (
            <Button
              icon="book"
              onClick={() => {
                window.location.hash = `/lesson/${sessionId}`
              }}
            >
              {c.lesson.toLesson}
            </Button>
          ) : (
            toQuiz
          )}
        </>
      )}
    </QuestionRun>
  )
}

export function LessonPage({
  request,
  locale,
  param,
}: {
  request: AuthorizedApiRequest
  locale: string
  param: string
}) {
  const c = learningCopy(locale)
  const language = languageOf(locale)
  const [sessionId = '', part = ''] = param.split('/')
  const step = Math.max(0, parts.indexOf(part as (typeof parts)[number]))
  const api = useCallback(
    (signal?: AbortSignal) => createLearningApi(request, signal),
    [request],
  )
  const lesson = useLoad(
    sessionId,
    useCallback(
      (signal: AbortSignal) => api(signal).lesson(sessionId),
      [api, sessionId],
    ),
  )
  const [finished, setFinished] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const done = lesson.value?.finished || finished === sessionId
  const go = (index: number) => {
    window.location.hash = `/lesson/${sessionId}${index ? `/${parts[index]}` : ''}`
  }
  const finish = async () => {
    if (done) return go(1)
    setBusy(true)
    setError('')
    try {
      await api().finishLesson(sessionId)
      setFinished(sessionId)
      go(1)
    } catch (failure) {
      setError(learningError(failure, c))
    } finally {
      setBusy(false)
    }
  }
  const back = (
    <a
      href="#/path"
      className={`inline-flex min-h-11 items-center gap-1 rounded-lg font-semibold text-action hover:underline ${focusRing}`}
    >
      <Icon name="back" />
      {c.lesson.back}
    </a>
  )
  if (!lesson.value)
    return (
      <div className="space-y-4">
        {back}
        {lesson.failed ? (
          <LoadFailed
            message={c.failed}
            retry={c.retry}
            onRetry={lesson.reload}
          />
        ) : (
          <Loading label={c.loading} />
        )}
      </div>
    )
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        {back}
        <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
          {lesson.value.title[language]}
        </h2>
        {step === 0 && (
          <p className="mt-2 text-ink-soft">{lesson.value.summary[language]}</p>
        )}
      </div>
      <nav aria-label={c.lesson.stepsLabel}>
        <ol className="grid grid-cols-3 gap-2">
          {c.lesson.steps.map((name, index) => {
            const locked = index > 0 && !done
            const style = `flex min-h-12 items-center justify-center gap-2 rounded-xl border px-2 text-sm font-semibold sm:text-base ${
              index === step
                ? 'border-action bg-brand-subtle text-action-hover'
                : 'border-line-soft bg-surface text-ink-soft'
            }`
            return (
              <li key={name}>
                {locked ? (
                  <span aria-disabled="true" className={`${style} opacity-70`}>
                    <Icon name="lock" className="size-4" />
                    {name}
                  </span>
                ) : (
                  <a
                    href={`#/lesson/${sessionId}${index ? `/${parts[index]}` : ''}`}
                    aria-current={index === step ? 'step' : undefined}
                    className={`${style} hover:border-action ${focusRing}`}
                  >
                    {name}
                  </a>
                )}
              </li>
            )
          })}
        </ol>
      </nav>
      {step === 0 ? (
        <>
          <LessonBody
            sections={lesson.value.sections}
            language={language}
            listen={c.listen}
          />
          {error && <Alert tone="danger">{error}</Alert>}
          <Button
            className="w-full sm:w-auto"
            disabled={busy}
            onClick={() => void finish()}
          >
            {done ? c.lesson.goPractice : c.lesson.finish}
          </Button>
        </>
      ) : !done ? (
        <EmptyState icon="lock" title={c.lesson.readFirst}>
          <Button className="mt-4" onClick={() => go(0)}>
            {c.lesson.toLesson}
          </Button>
        </EmptyState>
      ) : step === 1 ? (
        <PracticePanel api={api} sessionId={sessionId} locale={locale} c={c} />
      ) : (
        <QuizPanel api={api} sessionId={sessionId} language={language} c={c} />
      )}
    </div>
  )
}
