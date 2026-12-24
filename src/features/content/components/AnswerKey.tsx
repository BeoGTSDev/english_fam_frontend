import { Icon } from '../../../shared/ui/Icon'
import type { Option } from '../content.types'

/** For Admins only: the options with the right one marked by icon, text and colour. */
export function AnswerKey({
  answers,
  answersLabel,
  options,
  correct,
  label,
}: {
  answers: string[] | null
  answersLabel: string
  options: Option[]
  correct: string | null
  label: string
}) {
  if (answers)
    return (
      <div className="mt-3 rounded-xl border border-success bg-success-soft px-3 py-2">
        <p className="text-sm font-semibold text-success">{answersLabel}</p>
        {answers.map((answer) => (
          <p key={answer} lang="en">
            {answer}
          </p>
        ))}
      </div>
    )
  return (
    <ul className="mt-3 grid gap-2 sm:grid-cols-2">
      {options.map((option) => {
        const right = option.key === correct
        return (
          <li
            key={option.key}
            className={`flex items-start gap-2 rounded-xl border px-3 py-2 ${
              right
                ? 'border-success bg-success-soft font-semibold text-success'
                : 'border-line-soft'
            }`}
          >
            {right && <Icon name="check" className="mt-0.5 size-5" />}
            <span>
              {right && <span className="sr-only">{label}: </span>}
              {option.text}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
