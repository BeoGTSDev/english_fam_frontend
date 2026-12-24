import { useCallback } from 'react'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { useLoad } from '../../../shared/hooks/useLoad'
import { languageOf } from '../../../shared/i18n/language'
import { List, Row } from '../../../shared/ui/List'
import { Meter } from '../../../shared/ui/Meter'
import { Alert, Button, Card } from '../../../shared/ui/ui'
import { createLearningApi } from '../api/learning-api'
import type { LearningCopy } from '../learning.copy'
import type { PracticeTest } from '../learning.types'
import { useOpenLesson } from '../useOpenLesson'
import { ChoiceQuestion } from './ChoiceQuestion'
import { Score } from './Score'
import { takeFocus } from './take-focus'

/** The score, each part, the lessons that help, and every answer. */
export function TestResult({
  request,
  test,
  areas,
  onBack,
  locale,
  c,
}: {
  request: AuthorizedApiRequest
  test: PracticeTest
  areas: Record<string, string>
  onBack: () => void
  locale: string
  c: LearningCopy
}) {
  const language = languageOf(locale)
  const lesson = useOpenLesson(request, locale)
  // Only a lesson that is open on the path can be opened from here.
  const path = useLoad(
    test.id,
    useCallback(
      (signal: AbortSignal) => createLearningApi(request, signal).path(),
      [request],
    ),
  ).value
  const parts = [...new Set(test.questions.map((item) => item.domain))]
  const wrong = new Map(
    test.questions.flatMap(({ result }) =>
      result && !result.correct ? [[result.skillId, result.title]] : [],
    ),
  )
  const total = test.questionCount
  const correct = test.correctCount ?? 0
  return (
    <div
      ref={takeFocus}
      role="group"
      aria-label={c.tests.result}
      tabIndex={-1}
      className="space-y-6 outline-none"
    >
      <Score
        title={c.tests.points(tenths(correct, total, locale))}
        correct={correct}
        total={total}
        text={c.run.score}
      >
        <Button onClick={onBack}>{c.tests.back}</Button>
      </Score>
      <Card className="space-y-4">
        {parts.map((part) => {
          const items = test.questions.filter((item) => item.domain === part)
          return (
            <Meter
              key={part}
              label={areas[part] ?? part}
              value={items.filter((item) => item.result?.correct).length}
              max={items.length}
            />
          )
        })}
      </Card>
      {wrong.size > 0 && (
        <section className="space-y-3">
          <h3 className="text-xl font-semibold">{c.tests.lessons}</h3>
          {lesson.error && <Alert tone="danger">{lesson.error}</Alert>}
          <List>
            {[...wrong].map(([skillId, title]) => {
              const next = path?.items.find((item) => item.skillId === skillId)
              const sessionId =
                next?.sessionId ??
                path?.completed.find((item) => item.skillId === skillId)
                  ?.sessionId ??
                null
              const canOpen = sessionId !== null || (next && !next.locked)
              return (
                <Row
                  key={skillId}
                  title={title[language]}
                  note={path && !canOpen && c.path.locked}
                  disabled={lesson.busy}
                  onClick={
                    canOpen
                      ? () =>
                          void lesson.open({
                            sessionId,
                            roadmapItemId: next?.id ?? null,
                          })
                      : undefined
                  }
                />
              )
            })}
          </List>
        </section>
      )}
      <section className="space-y-4">
        <h3 className="text-xl font-semibold">{c.quiz.review}</h3>
        {test.questions.map((question, index) => (
          <Card key={question.id}>
            <ChoiceQuestion
              question={question}
              number={index + 1}
              selected={question.given}
              onSelect={() => {}}
              feedback={question.result}
              language={language}
              c={c}
            />
          </Card>
        ))}
      </section>
    </div>
  )
}

/** The mark out of ten that schools use, such as 8.5. */
export const tenths = (correct: number, total: number, locale: string) =>
  (Math.round((correct / total) * 100) / 10).toLocaleString(locale)
