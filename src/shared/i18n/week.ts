const day = (date: string) => new Date(`${date}T00:00:00Z`)

/** Counts on from a calendar day such as 2026-12-24. */
export const addDays = (date: string, days: number) =>
  new Date(day(date).getTime() + days * 864e5).toISOString().slice(0, 10)

/** The number on a wall calendar; the week with the first Thursday is 1. */
export const weekNumber = (monday: string) => {
  const thursday = addDays(monday, 3)
  return (
    1 +
    Math.floor(
      (day(thursday).getTime() -
        day(`${thursday.slice(0, 4)}-01-01`).getTime()) /
        (7 * 864e5),
    )
  )
}

/** Such as 21/12, or with the weekday. */
export const shortDate = (
  locale: string,
  date: string,
  weekday?: 'long' | 'short' | 'narrow',
) =>
  new Intl.DateTimeFormat(locale, {
    weekday,
    day: 'numeric',
    month: 'numeric',
    timeZone: 'UTC',
  }).format(day(date))
