import { useCallback } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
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
import { QuestionRun } from '../components/QuestionRun'
import { learningCopy } from '../learning.copy'

export function ReviewPage({
  request,
  locale,
}: {
  request: AuthorizedApiRequest
  locale: string
}) {
  const c = learningCopy(locale)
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
    <div className="space-y-6">
      <PageHeader title={c.review.title} />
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
    </div>
  )
}
