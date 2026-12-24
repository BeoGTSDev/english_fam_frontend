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
      <div className="mt-3">
        <p className="text-sm text-ink-soft">{answersLabel}</p>
        {answers.map((answer) => (
          <p key={answer} lang="en" className="font-medium text-success">
            {answer}
          </p>
        ))}
      </div>
    )
  return (
    <ul
      className={`mt-3 grid gap-x-4 gap-y-1 ${options.every((option) => option.text.length < 16) ? 'grid-cols-2' : ''}`}
    >
      {options.map((option) => {
        const right = option.key === correct
        return (
          <li
            key={option.key}
            className={`flex items-start gap-1.5 ${right ? 'font-semibold text-success' : 'pl-6.5'}`}
          >
            {right && <Icon name="check" className="mt-0.5 size-5 shrink-0" />}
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
