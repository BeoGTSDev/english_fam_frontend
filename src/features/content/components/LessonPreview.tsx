import { useCallback } from 'react'
import { ApprovalProblem } from '../../../shared/approvals'
import { languageOf, type AppLanguage } from '../../../shared/i18n/language'
import { useLoad } from '../../../shared/hooks/useLoad'
import { Dialog } from '../../../shared/ui/Dialog'
import { Alert, Button, LoadFailed, Loading } from '../../../shared/ui/ui'
import type { ContentCopy } from '../content.copy'
import type {
  Lesson,
  LessonExercise,
  LessonScreen,
  LessonSummary,
  StepQuestion,
} from '../content.types'
import { AnswerKey } from './AnswerKey'
import { LessonBody } from './LessonBody'
import { ScreenBody } from './ScreenBody'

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

/** The whole six-step lesson to read at once, with the answers. */
function Steps({ screens, c }: { screens: LessonScreen[]; c: ContentCopy }) {
  return screens
    .flatMap((screen) => (screen.again ? [screen, screen.again] : [screen]))
    .filter((screen, index, all) => all.indexOf(screen) === index)
    .map((screen, index) => (
      <div key={index} className="space-y-3 border-t border-line-soft pt-4">
        {/* The reading text is shown once, where the Student first meets it. */}
        <ScreenBody
          screen={screen.question ? { ...screen, read: [] } : screen}
          listen={c.listen}
        />
        {screen.question && <StepAnswer question={screen.question} c={c} />}
      </div>
    ))
}

function StepAnswer({
  question,
  c,
}: {
  question: StepQuestion
  c: ContentCopy
}) {
  const { text, english, picture, listen, options, answers, why } = question
  return (
    <>
      <p className="font-medium">
        {[picture, text].filter(Boolean).join(' ')}
        {english && (
          <span lang="en" className="block font-semibold">
            {english}
          </span>
        )}
      </p>
      <AnswerKey
        item={{
          text,
          listen,
          options,
          answers: answers.length > 0 ? answers : null,
          correct: options.find((option) => option.right)?.key ?? null,
        }}
        c={c}
      />
      <p className="text-sm text-ink-soft">{why}</p>
    </>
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
            <Steps screens={lesson.value.screens} c={c} />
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
