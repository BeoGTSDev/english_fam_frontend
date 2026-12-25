import { useId } from 'react'

/** A few short choices side by side, so one tap is enough. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  hideLabel = false,
}: {
  label: string
  options: readonly { value: T; text: string }[]
  value: T | ''
  onChange: (value: T) => void
  /** The label is then only read by screen readers. */
  hideLabel?: boolean
}) {
  const name = useId()
  return (
    <fieldset>
      <legend
        className={hideLabel ? 'sr-only' : 'mb-1.5 text-sm font-semibold'}
      >
        {label}
      </legend>
      <div
        className={`flex rounded-xl bg-hover p-1 ${value === '' ? 'divide-x divide-line' : 'gap-1'}`}
      >
        {options.map((option) => (
          <label
            key={option.value}
            className={`flex min-h-10 flex-1 cursor-pointer items-center justify-center px-2 has-checked:rounded-lg has-focus-visible:rounded-lg font-medium whitespace-nowrap hover:text-ink ${value === '' ? 'text-ink' : 'text-ink-soft'} has-checked:bg-raised has-checked:text-action-hover has-checked:shadow-card has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus`}
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            {option.text}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
