import { useCallback, useState } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { Segmented } from '../../../shared/ui/Segmented'
import { StartCard } from '../../../shared/ui/StartCard'
import {
  Button,
  EmptyState,
  LoadFailed,
  Loading,
  PageHeader,
} from '../../../shared/ui/ui'
import { createProgressApi } from '../../progress'
import { createLearningApi } from '../api/learning-api'
import { MistakesPanel } from '../components/MistakesPanel'
import { QuestionRun } from '../components/QuestionRun'
import { TestsPanel } from '../components/TestsPanel'
import { learningCopy, type LearningCopy } from '../learning.copy'

const tabs = ['due', 'mistakes', 'tests'] as const

/** What is due, the questions that went wrong, and tests as at school. */
export function ReviewPage({
  request,
  locale,
  param,
}: {
  request: AuthorizedApiRequest
  locale: string
  /** The tab to start with. */
  param?: string
}) {
  const c = learningCopy(locale)
  const [tab, setTab] = useState<(typeof tabs)[number]>(
    tabs.find((item) => item === param) ?? 'due',
  )
  return (
    <div className="space-y-6">
      <PageHeader title={c.review.title} />
      <Segmented
        label={c.review.title}
        hideLabel
        options={tabs.map((value) => ({ value, text: c.review.tabs[value] }))}
        value={tab}
        onChange={setTab}
      />
      {tab === 'mistakes' ? (
        <MistakesPanel request={request} language={languageOf(locale)} c={c} />
      ) : tab === 'tests' ? (
        <TestsPanel request={request} locale={locale} c={c} />
      ) : (
        <DuePanel request={request} locale={locale} c={c} />
      )}
    </div>
  )
}

function DuePanel({
  request,
  locale,
  c,
}: {
  request: AuthorizedApiRequest
  locale: string
  c: LearningCopy
}) {
  const due = useLoad(
    'review',
    useCallback(
      (signal: AbortSignal) => createLearningApi(request, signal).reviews(),
      [request],
    ),
  )
  // Words have their own page, so an empty one here says where they are.
  const wordsDue = useLoad(
    'words-due',
    useCallback(
      async (signal: AbortSignal) =>
        (await createProgressApi(request, signal).home()).wordsDue,
      [request],
    ),
  )
  return (
    <>
      {due.failed ? (
        <LoadFailed message={c.failed} retry={c.retry} onRetry={due.reload} />
      ) : !due.value ? (
        <Loading label={c.loading} />
      ) : due.value.length === 0 ? (
        wordsDue.value ? (
          <>
            <StartCard
              title={c.review.words}
              text={c.review.wordsDue(wordsDue.value)}
              action={c.path.start}
              href="#/words"
            />
            <section className="space-y-1">
              <h3 className="text-lg font-semibold">{c.review.questions}</h3>
              <p className="text-ink-soft">{c.review.emptyText}</p>
            </section>
          </>
        ) : (
          <EmptyState icon="check" title={c.review.empty}>
            {c.review.emptyText}
          </EmptyState>
        )
      ) : (
        <QuestionRun
          key={due.value.map((item) => item.id).join()}
          questions={due.value}
          answer={(id, attempt, option) =>
            createLearningApi(request).answerReview(id, attempt, option)
          }
          language={languageOf(locale)}
          c={c}
        >
          {() => (
            <>
              <Button kind="secondary" onClick={due.reload}>
                {c.review.more}
              </Button>
              <Button
                onClick={() => {
                  window.location.hash = '/home'
                }}
              >
                {c.review.home}
              </Button>
            </>
          )}
        </QuestionRun>
      )}
    </>
  )
}
