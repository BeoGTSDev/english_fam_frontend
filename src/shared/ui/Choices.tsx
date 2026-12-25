import { isPicture } from '../question/answer'
import { Icon } from './Icon'

// A picture before the words, such as "🍎 quả táo", is drawn large enough for a child.
const leadingPicture = /^(\p{Extended_Pictographic}\S*) (?=.)/u

/**
 * The possible answers of one question. Once the right one is known, right
 * and wrong are shown by icon and color. Inside `.live` they also move a little.
 */
export function Choices({
  name,
  options,
  chosen,
  onChoose,
  correct,
  language = 'en',
}: {
  name: string
  options: readonly { key: string; text: string }[]
  chosen: string | null
  onChoose: (key: string) => void
  correct?: string | null
  /** Of the answers. */
  language?: string
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {options.map((option) => {
        const right = option.key === correct
        const wrong = Boolean(correct) && !right && option.key === chosen
        return (
          <label
            key={option.key}
            className={`flex min-h-14 items-center gap-3 rounded-xl border-2 px-4 py-3 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus ${
              right
                ? 'border-success bg-success-soft'
                : wrong
                  ? 'border-danger bg-danger-soft motion-safe:in-[.live]:animate-shake'
                  : correct
                    ? 'border-transparent text-ink-soft'
                    : 'cursor-pointer border-line hover:border-action has-checked:border-action has-checked:bg-brand-subtle'
            }`}
          >
            <span className="grid size-5 shrink-0 place-items-center">
              <input
                type="radio"
                name={name}
                value={option.key}
                checked={chosen === option.key}
                onChange={() => onChoose(option.key)}
                // The colors and marks say it all once it is answered.
                className={correct ? 'sr-only' : 'tick'}
              />
              {right && (
                <Icon
                  name="check"
                  className="size-5 text-success motion-safe:in-[.live]:animate-pop"
                />
              )}
              {wrong && <Icon name="close" className="size-5 text-danger" />}
            </span>
            <span
              lang={language}
              className={`min-w-0 grow whitespace-pre-wrap ${isPicture(option.text) ? 'text-4xl leading-tight' : ''}`}
            >
              {option.text.split(leadingPicture).map((part, at) =>
                at % 2 ? (
                  <span key={at} className="mr-3 align-middle text-3xl">
                    {part}
                  </span>
                ) : (
                  part
                ),
              )}
            </span>
          </label>
        )
      })}
    </div>
  )
}
