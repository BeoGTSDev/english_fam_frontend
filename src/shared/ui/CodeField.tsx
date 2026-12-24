import { useEffect, useId, useRef, type KeyboardEvent } from 'react'

/** Six single-digit boxes, like for a one-time code. The value has 0–6 digits. */
export function CodeField({
  label,
  digitLabel,
  value,
  onChange,
  disabled,
  firstFocus,
  length = 6,
}: {
  label: string
  /** Read before the number of each box, such as "Digit". */
  digitLabel: string
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  firstFocus?: boolean
  length?: number
}) {
  const id = useId()
  const boxes = useRef<(HTMLInputElement | null)[]>([])
  // Focus moves before the next render, so the newest value is kept here.
  const filled = useRef(value.length)
  useEffect(() => {
    filled.current = value.length
  }, [value])
  const change = (next: string) => {
    filled.current = next.length
    onChange(next)
  }
  const focus = (index: number) =>
    boxes.current[Math.max(0, Math.min(index, length - 1))]?.focus()

  const write = (index: number, typed: string) => {
    const digits = typed.replace(/\D/g, '')
    if (!digits) return
    const start = Math.min(index, value.length)
    const next = (
      value.slice(0, start) +
      digits +
      value.slice(start + digits.length)
    ).slice(0, length)
    change(next)
    focus(start + digits.length)
  }
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (event.key === 'Backspace') {
      event.preventDefault()
      const at = value[index] ? index : index - 1
      if (at < 0) return
      change(value.slice(0, at) + value.slice(at + 1))
      focus(at)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      focus(index - 1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      focus(Math.min(index + 1, value.length))
    }
  }
  return (
    <div role="group" aria-labelledby={id}>
      <p id={id} className="text-sm font-semibold">
        {label}
      </p>
      <div className="mt-1.5 grid max-w-80 grid-cols-6 gap-2">
        {Array.from({ length }, (_, index) => (
          <input
            key={index}
            ref={(box) => {
              boxes.current[index] = box
            }}
            data-first-focus={firstFocus && index === 0 ? '' : undefined}
            autoFocus={firstFocus && index === 0}
            aria-label={`${digitLabel} ${index + 1}`}
            className="h-13 w-full min-w-0 rounded-xl border border-line bg-surface text-center text-xl font-bold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            data-1p-ignore
            data-lpignore="true"
            disabled={disabled}
            value={value[index] ?? ''}
            onFocus={(event) => {
              // The first empty box is always the next one to fill.
              if (index > filled.current) focus(filled.current)
              else event.target.select()
            }}
            onChange={(event) => {
              const typed = event.target.value
              const old = value[index]
              write(
                index,
                old && typed.length > 1 ? typed.replace(old, '') || old : typed,
              )
            }}
            onPaste={(event) => {
              event.preventDefault()
              write(0, event.clipboardData.getData('text'))
            }}
            onKeyDown={(event) => onKeyDown(event, index)}
          />
        ))}
      </div>
    </div>
  )
}
