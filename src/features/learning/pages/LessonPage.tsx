import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useTapWords } from '../../../shared/dictionary/useTapWords'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { Icon } from '../../../shared/ui/Icon'
import {
  Alert,
  BackLink,
  Button,
  EmptyState,
  focusRing,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { LessonBody } from '../../content'
import { createLearningApi, type LearningApi } from '../api/learning-api'
import { LessonRun } from '../components/LessonRun'
import { QuestionRun } from '../components/QuestionRun'
import { wordScreens } from '../word-screens'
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
  const words = useTapWords(request, locale)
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
  const back = <BackLink href="#/path" text={c.lesson.back} />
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
    <div className="space-y-6">
      <div>
        {back}
        <PageHeader
          title={lesson.value.title[language]}
          intro={step === 0 ? lesson.value.summary[language] : undefined}
        />
      </div>
      <nav aria-label={c.lesson.stepsLabel}>
        <ol className="grid grid-cols-3 gap-1 rounded-xl bg-hover p-1 sm:max-w-lg">
          {c.lesson.steps.map((name, index) => {
            const locked = index > 0 && !done
            const style = `flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2 font-medium whitespace-nowrap ${
              index === step
                ? 'bg-raised text-action-hover shadow-card'
                : 'text-ink-soft'
            }`
            return (
              <li key={name}>
                {locked ? (
                  <span aria-disabled="true" className={style}>
                    <Icon name="lock" className="size-4" />
                    {name}
                  </span>
                ) : (
                  <a
                    href={`#/lesson/${sessionId}${index ? `/${parts[index]}` : ''}`}
                    aria-current={index === step ? 'step' : undefined}
                    className={`${style} hover:text-ink ${focusRing}`}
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
          {lesson.value.screens.length > 0 ? (
            <LessonRun
              key={sessionId}
              id={sessionId}
              screens={lesson.value.screens}
              words={wordScreens(lesson.value.words, c.steps.word)}
              language={language}
              english={words.english}
              c={c}
            >
              {(forget) => (
                <Button
                  disabled={busy}
                  onClick={() => {
                    forget()
                    void finish()
                  }}
                >
                  {c.lesson.goPractice}
                </Button>
              )}
            </LessonRun>
          ) : (
            <>
              <LessonBody
                sections={lesson.value.sections}
                language={language}
                listen={c.listen}
                english={words.english}
              />
              <Button
                className="w-full sm:w-auto"
                disabled={busy}
                onClick={() => void finish()}
              >
                {done ? c.lesson.goPractice : c.lesson.finish}
              </Button>
            </>
          )}
          {error && <Alert tone="danger">{error}</Alert>}
          {words.panel}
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
