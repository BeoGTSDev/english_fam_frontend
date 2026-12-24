import { useCallback } from 'react'
import { ApprovalProblem } from '../../../shared/approvals'
import { languageOf, type AppLanguage } from '../../../shared/i18n/language'
import { useLoad } from '../../../shared/hooks/useLoad'
import { Dialog } from '../../../shared/ui/Dialog'
import { Alert, Button, LoadFailed, Loading } from '../../../shared/ui/ui'
import type { ContentCopy } from '../content.copy'
import type { Lesson, LessonExercise, LessonSummary } from '../content.types'
import { AnswerKey } from './AnswerKey'
import { LessonBody } from './LessonBody'

const repeats = ({ explanation, answers }: LessonExercise) =>
  Boolean(answers && explanation?.vi.endsWith(`: "${answers[0]}"`))

function Exercises({
  title,
  items,
  language,
  c,
}: {
  title: string
  items: LessonExercise[]
  language: AppLanguage
  c: ContentCopy
}) {
  return (
    <section className="border-t border-line pt-6">
      <h3 className="text-xl font-bold">{title}</h3>
      <ol className="divide-y divide-line-soft">
        {items.map((item, index) => (
          <li key={item.id} className="space-y-2 py-4">
            <p lang="en" className="font-medium whitespace-pre-line">
              {index + 1}. {item.text}
            </p>
            <AnswerKey item={item} c={c} />
            {/* Many tips only repeat the answer above. */}
            {item.explanation && !repeats(item) && (
              <p className="text-sm text-ink-soft">
                {item.explanation[language]}
              </p>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}

export function LessonPreview({
  summary,
  load,
  locale,
  notice,
  waiting,
  onPublish,
  onClose,
  c,
}: {
  summary: LessonSummary
  load: (versionId: string) => Promise<Lesson>
  locale: string
  notice: string
  waiting: boolean
  onPublish: () => void
  onClose: () => void
  c: ContentCopy
}) {
  const id = summary.versionId
  const language = languageOf(locale)
  const lesson = useLoad(
    id,
    useCallback(() => load(id), [load, id]),
  )
  return (
    <Dialog
      title={summary.title[language]}
      closeLabel={c.close}
      onClose={onClose}
      footer={
        waiting &&
        lesson.value && (
          <Button className="w-full" onClick={onPublish}>
            {c.lessons.publish}
          </Button>
        )
      }
    >
      <div className="space-y-6">
        {notice && <Alert tone="success">{notice}</Alert>}
        <ApprovalProblem kind="lesson" locale={locale} />
        <p className="text-sm text-ink-soft">
          {[
            `${c.level} ${summary.level}`,
            ...summary.skills
              .map((skill) => skill[language])
              .filter((name) => name !== summary.title[language]),
          ].join(' · ')}
        </p>
        {lesson.value ? (
          <>
            <p className="text-ink-soft">{lesson.value.summary[language]}</p>
            <LessonBody sections={lesson.value.sections} language={language} />
            {(
              [
                ['PRACTICE', c.lessons.practice],
                ['QUIZ', c.lessons.quiz],
              ] as const
            ).map(([type, title]) => (
              <Exercises
                key={type}
                title={title}
                items={lesson.value!.exercises.filter(
                  (item) => item.type === type,
                )}
                language={language}
                c={c}
              />
            ))}
          </>
        ) : lesson.failed ? (
          <LoadFailed
            message={c.failed}
            retry={c.retry}
            onRetry={lesson.reload}
          />
        ) : (
          <Loading label={c.loading} />
        )}
      </div>
    </Dialog>
  )
}
