import { familyTimeZone } from '../../../shared/i18n/language'
import type { PlannedTest } from '../api/test-api'
import { testCopy } from '../test.copy'

const format = (locale: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale, { ...options, timeZone: familyTimeZone })
export const timeOf = (value: string, locale: string) =>
  format(locale, { hour: 'numeric', minute: '2-digit' }).format(new Date(value))
export const dayTime = (value: string, locale: string) =>
  `${timeOf(value, locale)}, ${format(locale, { weekday: 'long', day: 'numeric', month: 'numeric' }).format(new Date(value))}`

/** When a planned test opens, and how long it takes. */
export function TestWhen({
  test,
  locale,
}: {
  test: PlannedTest
  locale: string
}) {
  const [when, rest] = testCopy(locale).when(
    dayTime(test.opens_at, locale),
    test.duration_minutes,
  )
  return (
    <p className="mt-2 text-lg text-ink-soft">
      <strong className="text-ink">{when}</strong>
      {rest}
    </p>
  )
}
