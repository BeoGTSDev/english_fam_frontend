import { isPicture } from '../../../shared/question/answer'
import { Icon } from '../../../shared/ui/Icon'
import { Speak, SpokenLines } from '../../../shared/ui/Speak'
import type { ContentCopy } from '../content.copy'
import type { LessonExercise } from '../content.types'

/** For Admins only: what is heard, and the options with the right one marked. */
export function AnswerKey({
  item: { text, listen, answers, options, correct },
  c,
}: {
  item: Pick<
    LessonExercise,
    'text' | 'listen' | 'answers' | 'options' | 'correct'
  >
  c: Pick<ContentCopy, 'answer' | 'listen'>
}) {
  const short = options.every((option) => option.text.length < 16)
  return (
    <div className="space-y-3">
      {listen && (
        <div className="flex items-center gap-3">
          <Speak {...listen} label={c.listen} />
          <div>
            <SpokenLines text={listen.text} />
          </div>
        </div>
      )}
      {/* What is only read aloud already stands in the question. */}
      {answers && !(answers.length === 1 && text.includes(answers[0]!)) && (
        <p>
          <span className="text-ink-soft">{c.answer}: </span>
          <span lang="en" className="font-semibold text-success">
            {answers.join(' / ')}
          </span>
        </p>
      )}
      {!answers && (
        <ul
          className={`grid gap-x-4 gap-y-1 ${short ? 'grid-cols-2 sm:grid-cols-4' : ''}`}
        >
          {options.map((option) => {
            const right = option.key === correct
            return (
              <li
                key={option.key}
                className={`flex items-start gap-1.5 ${right ? 'font-semibold text-success' : 'pl-6.5'}`}
              >
                {right && (
                  <Icon name="check" className="mt-0.5 size-5 shrink-0" />
                )}
                <span className={isPicture(option.text) ? 'text-2xl' : ''}>
                  {right && <span className="sr-only">{c.answer}: </span>}
                  {option.text}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
