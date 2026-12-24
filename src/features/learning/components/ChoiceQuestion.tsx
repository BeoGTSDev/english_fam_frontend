import type { AppLanguage } from '../../../shared/i18n/language'
import { Icon } from '../../../shared/ui/Icon'
import { optionOf, type GivenAnswer } from '../../../shared/question/answer'
import { OpenAnswer } from '../../../shared/ui/OpenAnswer'
import { Listen } from '../../../shared/ui/Speak'
import type { LearningCopy } from '../learning.copy'
import type { Choice, Feedback } from '../learning.types'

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
  const chosen = optionOf(selected)
  const answer = question.options.find(
    (option) => option.key === feedback?.correctKey,
  )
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
          <div className="grid gap-3 sm:grid-cols-2">
            {question.options.map((option) => {
              const right = feedback && option.key === feedback.correctKey
              const wrong = feedback && !right && option.key === chosen
              return (
                <label
                  key={option.key}
                  className={`flex min-h-14 items-center gap-3 rounded-xl border-2 px-4 py-3 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus ${
                    right
                      ? 'border-success bg-success-soft'
                      : wrong
                        ? 'border-danger bg-danger-soft'
                        : feedback
                          ? 'border-line-soft'
                          : 'cursor-pointer border-line hover:border-action has-checked:border-action has-checked:bg-brand-subtle'
                  }`}
                >
                  <input
                    type="radio"
                    name={question.id}
                    value={option.key}
                    checked={chosen === option.key}
                    onChange={() => onSelect({ option_key: option.key })}
                    className={
                      // The colors and marks say it all once it is answered.
                      feedback ? 'sr-only' : 'size-5 shrink-0 accent-action'
                    }
                  />
                  <span
                    lang={question.optionsIn ?? 'en'}
                    className="min-w-0 grow"
                  >
                    {option.text}
                  </span>
                  {right && (
                    <Icon name="check" className="size-5 text-success" />
                  )}
                  {wrong && (
                    <Icon name="close" className="size-5 text-danger" />
                  )}
                </label>
              )
            })}
          </div>
        </fieldset>
      )}
      {feedback && (
        <div
          className={`mt-4 rounded-xl p-4 ${feedback.correct ? 'bg-success-soft' : 'bg-warning-soft'}`}
        >
          <p
            className={`font-semibold ${feedback.correct ? 'text-success' : 'text-warning'}`}
          >
            {feedback.correct ? c.run.right : c.run.wrong}
          </p>
          {!feedback.correct && answer && (
            <p className="mt-1">
              {c.run.answer}{' '}
              <strong lang={question.optionsIn ?? 'en'}>{answer.text}</strong>.
            </p>
          )}
          {feedback.explanation && (
            <p className="mt-1 text-ink-soft">
              {feedback.explanation[language]}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
