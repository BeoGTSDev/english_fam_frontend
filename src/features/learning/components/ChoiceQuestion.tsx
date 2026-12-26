import type { AppLanguage } from '../../../shared/i18n/language'
import { optionOf, type GivenAnswer } from '../../../shared/question/answer'
import { Choices } from '../../../shared/ui/Choices'
import { OpenAnswer } from '../../../shared/ui/OpenAnswer'
import { Listen } from '../../../shared/ui/Speak'
import type { LearningCopy } from '../learning.copy'
import type { Choice, Feedback } from '../learning.types'

/** What is right, unless it was answered so, and why. */
export function RightAnswer({
  question,
  feedback,
  language,
  c,
}: {
  question: Choice
  feedback: Feedback
  language: AppLanguage
  c: LearningCopy
}) {
  const answer = question.options.find(
    (option) => option.key === feedback.correctKey,
  )
  return (
    <>
      {!feedback.correct && answer && (
        <p className="mt-1">
          {c.run.answer}{' '}
          <strong lang={question.optionsIn ?? 'en'}>{answer.text}</strong>
        </p>
      )}
      {feedback.explanation && (
        <p className="mt-1 text-ink-soft">{feedback.explanation[language]}</p>
      )}
    </>
  )
}

/** One question: choose, speak or type. Right and wrong are shown by icon, words and colour. */
export function ChoiceQuestion({
  question,
  number,
  selected,
  onSelect,
  disabled = false,
  feedback,
  language,
  c,
}: {
  question: Choice
  number?: number
  selected: GivenAnswer | null
  onSelect: (answer: GivenAnswer | null) => void
  disabled?: boolean
  feedback?: Feedback | null
  language: AppLanguage
  c: LearningCopy
}) {
  return (
    <div>
      <p
        id={`${question.id}-text`}
        lang={question.textIn ? undefined : 'en'}
        className="mb-4 text-lg font-semibold whitespace-pre-line sm:text-xl"
      >
        {number !== undefined && `${number}. `}
        {question.text}
      </p>
      {question.about && (
        <p
          lang="en"
          className="mb-4 rounded-xl bg-canvas p-4 text-lg whitespace-pre-line"
        >
          {question.about}
        </p>
      )}
      {/* Outside the answers, so it still plays after the question is answered. */}
      {question.listen && (
        <Listen
          script={question.listen}
          language={language}
          reveal={Boolean(feedback)}
        />
      )}
      {question.open && (
        <OpenAnswer
          id={question.id}
          open={question.open}
          value={selected}
          onChange={onSelect}
          disabled={disabled || Boolean(feedback)}
          language={language}
        />
      )}
      {!question.open && (
        <fieldset
          aria-labelledby={`${question.id}-text`}
          disabled={disabled || Boolean(feedback)}
          className="min-w-0"
        >
          <Choices
            name={question.id}
            options={question.options}
            chosen={optionOf(selected)}
            onChoose={(key) => onSelect({ option_key: key })}
            correct={feedback?.correctKey}
            language={question.optionsIn}
          />
        </fieldset>
      )}
      {feedback && (
        <div
          className={`mt-4 rounded-xl p-4 ${feedback.correct ? 'bg-success-soft' : `bg-warning-soft ${question.open ? 'motion-safe:in-[.live]:animate-shake' : ''}`}`}
        >
          <p
            className={`font-semibold ${feedback.correct ? 'text-success' : 'text-warning'}`}
          >
            {feedback.correct ? c.run.right : c.run.wrong}
          </p>
          <RightAnswer
            question={question}
            feedback={feedback}
            language={language}
            c={c}
          />
        </div>
      )}
    </div>
  )
}
