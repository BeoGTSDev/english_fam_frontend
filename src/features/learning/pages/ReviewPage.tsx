import { useCallback } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { List, Row } from '../../../shared/ui/List'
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
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={c.review.title} />
      {due.failed ? (
        <LoadFailed message={c.failed} retry={c.retry} onRetry={due.reload} />
      ) : !due.value ? (
        <Loading label={c.loading} />
      ) : due.value.length === 0 ? (
        <>
          <EmptyState icon="check" title={c.review.empty}>
            {c.review.emptyText}
          </EmptyState>
          {wordsDue.value ? (
            <List>
              <Row title={c.review.words(wordsDue.value)} href="#/words" />
            </List>
          ) : null}
        </>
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
