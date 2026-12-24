import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { AppError } from '../../../shared/errors/app-error'
import { timeLeft } from '../../../shared/hooks/useCountdown'
import { useLoad } from '../../../shared/hooks/useLoad'
import { dayFormat, languageOf } from '../../../shared/i18n/language'
import { FirstFew, List, Row } from '../../../shared/ui/List'
import { StartCard } from '../../../shared/ui/StartCard'
import {
  Alert,
  Button,
  EmptyState,
  LoadFailed,
  Loading,
} from '../../../shared/ui/ui'
import { progressCopy } from '../../progress'
import { createLearningApi } from '../api/learning-api'
import { learningError, type LearningCopy } from '../learning.copy'
import type { PracticeTest, TestKind } from '../learning.types'
import { TestPaper } from './TestPaper'
import { TestResult, tenths } from './TestResult'

/** Tests as at school: short or end of term, with the time running. */
export function TestsPanel({
  request,
  locale,
  c,
}: {
  request: AuthorizedApiRequest
  locale: string
  c: LearningCopy
}) {
  const language = languageOf(locale)
  const { areas, guardian: names } = progressCopy(locale)
  const day = dayFormat(locale)
  const api = useCallback(
    (signal?: AbortSignal) => createLearningApi(request, signal),
    [request],
  )
  const tests = useLoad(
    'tests',
    useCallback((signal: AbortSignal) => api(signal).tests(), [api]),
  )
  const [chosen, setChosen] = useState<TestKind | null>(null)
  const [test, setTest] = useState<PracticeTest | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const show = useCallback((next: PracticeTest | null) => {
    setTest(next)
    window.scrollTo({ top: 0 })
  }, [])
  const open = async (load: () => Promise<PracticeTest>) => {
    setBusy(true)
    setError('')
    try {
      show(await load())
    } catch (failure) {
      setError(
        failure instanceof AppError &&
          failure.code === 'PRACTICE_TEST_NOT_READY'
          ? c.tests.notReady
          : learningError(failure, c),
      )
    } finally {
      setBusy(false)
    }
  }

  if (test?.finishedAt)
    return (
      <TestResult
        request={request}
        test={test}
        areas={areas}
        onBack={() => {
          show(null)
          tests.reload()
        }}
        locale={locale}
        c={c}
      />
    )
  if (test)
    return (
      <TestPaper
        api={api}
        test={test}
        title={`${names[test.kind]} · ${c.tests.grade(test.level)}`}
        areas={areas}
        onDone={show}
        language={language}
        c={c}
      />
    )
  if (tests.failed)
    return (
      <LoadFailed message={c.failed} retry={c.retry} onRetry={tests.reload} />
    )
  if (tests.value === undefined) return <Loading label={c.loading} />
  if (tests.value === null)
    return (
      <EmptyState icon="flag" title={c.path.empty}>
        {c.path.emptyText}
      </EmptyState>
    )
  const { level, kinds, items } = tests.value
  const current = items.find((item) => !item.finishedAt)
  const done = items.filter((item) => item.finishedAt)
  return (
    <>
      {error && <Alert tone="danger">{error}</Alert>}
      {current ? (
        <StartCard
          title={names[current.kind]}
          text={c.tests.time(
            timeLeft(current.secondsLeft ?? 0, c.tests.minutes),
          )}
          action={c.path.resume}
          disabled={busy}
          onStart={() => void open(() => api().test(current.id))}
        />
      ) : (
        <List>
          {kinds.map(({ kind, minutes, questionCount }) => (
            <Row
              key={kind}
              title={names[kind]}
              note={`${c.tests.grade(level)} · ${c.tests.size(questionCount)} · ${c.tests.minutes(minutes)}`}
              expanded={chosen === kind}
              onClick={() => setChosen(chosen === kind ? null : kind)}
            >
              {chosen === kind && (
                <>
                  <p className="mb-3 text-ink-soft">{c.tests.before}</p>
                  <Button
                    className="w-full sm:w-auto"
                    disabled={busy}
                    onClick={() => void open(() => api().startTest(kind))}
                  >
                    {c.path.start}
                  </Button>
                </>
              )}
            </Row>
          ))}
        </List>
      )}
      {done.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-lg font-semibold">{c.tests.done}</h3>
          <FirstFew items={done} few={5} more={progressCopy(locale).more}>
            {(shown) => (
              <List>
                {shown.map((item) => (
                  <Row
                    key={item.id}
                    title={names[item.kind]}
                    note={`${day(item.finishedAt!)} · ${c.tests.grade(item.level)}`}
                    end={
                      <strong className="tabular-nums">
                        {tenths(
                          item.correctCount ?? 0,
                          item.questionCount,
                          locale,
                        )}
                      </strong>
                    }
                    disabled={busy}
                    onClick={() => void open(() => api().test(item.id))}
                  />
                ))}
              </List>
            )}
          </FirstFew>
        </section>
      )}
    </>
  )
}
