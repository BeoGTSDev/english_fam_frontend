import { useCallback } from 'react'
import type { AppLanguage } from '../../../shared/i18n/language'
import { useLoad } from '../../../shared/hooks/useLoad'
import { Dialog } from '../../../shared/ui/Dialog'
import { Listen } from '../../../shared/ui/Speak'
import {
  Alert,
  Badge,
  Button,
  LoadFailed,
  Loading,
} from '../../../shared/ui/ui'
import type { ContentCopy } from '../content.copy'
import type { Lesson, LessonExercise, LessonSummary } from '../content.types'
import { AnswerKey } from './AnswerKey'
import { LessonBody } from './LessonBody'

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
    <section>
      <h3 className="mb-3 text-lg font-semibold">{title}</h3>
      <ol className="space-y-4">
        {items.map((item, index) => (
          <li
            key={item.id}
            className="rounded-2xl border border-line-soft p-4 sm:p-5"
          >
            <p lang="en" className="font-medium whitespace-pre-line">
              {index + 1}. {item.text}
            </p>
            {item.listen && (
              <Listen script={item.listen} language={language} reveal />
            )}
            <AnswerKey
              answers={item.answers}
              answersLabel={c.accepted}
              options={item.options}
              correct={item.correct}
              label={c.answer}
            />
            {item.explanation && (
              <p className="mt-3 text-sm text-ink-soft">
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
  language,
  notice,
  error,
  busy,
  onPublish,
  onClose,
  c,
}: {
  summary: LessonSummary
  load: (versionId: string, signal: AbortSignal) => Promise<Lesson>
  language: AppLanguage
  notice: string
  error: string
  busy: boolean
  onPublish: () => void
  onClose: () => void
  c: ContentCopy
}) {
  const id = summary.versionId
  const lesson = useLoad(
    id,
    useCallback((signal: AbortSignal) => load(id, signal), [load, id]),
  )
  return (
    <Dialog
      title={summary.title[language]}
      closeLabel={c.close}
      onClose={onClose}
    >
      <div className="space-y-6">
        {notice && <Alert tone="success">{notice}</Alert>}
        <div className="flex flex-wrap gap-2">
          <Badge tone="info">
            {c.level} {summary.level}
          </Badge>
          {summary.skills.map((skill) => (
            <Badge key={skill.code}>{skill[language]}</Badge>
          ))}
        </div>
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
            {error && <Alert tone="danger">{error}</Alert>}
            {summary.status === 'DRAFT' && (
              <div className="flex flex-wrap gap-3">
                <Button icon="check" disabled={busy} onClick={onPublish}>
                  {c.lessons.publish}
                </Button>
                <Button kind="secondary" disabled={busy} onClick={onClose}>
                  {c.cancel}
                </Button>
              </div>
            )}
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
