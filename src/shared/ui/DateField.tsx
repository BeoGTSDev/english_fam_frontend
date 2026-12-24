import { useState } from 'react'
import { Select } from './Select'

const daysIn = (year: string, month: string) =>
  new Date(Date.UTC(Number(year || 2000), Number(month || 1), 0)).getUTCDate()
const two = (value: number) => String(value).padStart(2, '0')

/**
 * Day, month and year as three dropdowns. The value is an ISO date, '' when
 * nothing is chosen, or null while only a part is chosen.
 */
export function DateField({
  label,
  parts,
  value,
  onChange,
  hideLabel = false,
  tallLabel = false,
}: {
  label: string
  parts: { day: string; month: string; year: string; none: string }
  value: string
  onChange: (value: string | null) => void
  /** The label is then only read by screen readers. */
  hideLabel?: boolean
  /** On phones the line of the label has room for one more field. */
  tallLabel?: boolean
}) {
  const [date, setDate] = useState(() => {
    const [year = '', month = '', day = ''] = value.split('-')
    return { year, month, day }
  })
  const change = (next: Partial<typeof date>) => {
    const merged = { ...date, ...next }
    // The 31st becomes the last day of a shorter month.
    if (merged.day && Number(merged.day) > daysIn(merged.year, merged.month))
      merged.day = two(daysIn(merged.year, merged.month))
    setDate(merged)
    const { year, month, day } = merged
    onChange(
      year && month && day
        ? `${year}-${month}-${day}`
        : year || month || day
          ? null
          : '',
    )
  }
  const thisYear = new Date().getFullYear()
  const numbers = (from: number, count: number, step = 1) =>
    Array.from({ length: count }, (_, index) => two(from + index * step))
  const options = (part: 'day' | 'month' | 'year', values: string[]) => [
    { value: '', text: parts.none },
    ...values.map((item) => ({
      value: item,
      // A year is clear without its name, and this fits a small phone.
      text: part === 'year' ? item : `${parts[part]} ${Number(item)}`,
    })),
  ]
  return (
    <fieldset className="min-w-0">
      <legend
        className={
          hideLabel
            ? 'sr-only'
            : `text-sm font-semibold ${tallLabel ? 'max-sm:leading-11' : ''}`
        }
      >
        {label}
      </legend>
      <div className="mt-1.5 grid grid-cols-[1fr_1.1fr_1fr] gap-2">
        {(
          [
            ['day', numbers(1, daysIn(date.year, date.month))],
            ['month', numbers(1, 12)],
            ['year', numbers(thisYear, 100, -1)],
          ] as const
        ).map(([part, values]) => (
          <Select
            key={part}
            label={parts[part]}
            hideLabel
            placeholder={parts[part]}
            options={options(part, values)}
            value={date[part]}
            onChange={(next) => change({ [part]: next })}
          />
        ))}
      </div>
    </fieldset>
  )
}
