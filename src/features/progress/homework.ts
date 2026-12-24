import { dayOf, familyTimeZone } from '../../shared/i18n/language'
import type { ProgressCopy } from './progress.copy'
import type { HomeworkLesson } from './progress.types'

/** The family's day, some days from now. */
export const dayAhead = (days: number) => dayOf(Date.now() + days * 864e5)

/** Today, tomorrow, or the weekday with its date. */
export const dayName = (day: string, locale: string, c: ProgressCopy) =>
  day === dayAhead(0)
    ? c.homework.today
    : day === dayAhead(1)
      ? c.homework.tomorrow
      : new Intl.DateTimeFormat(locale, {
          weekday: 'short',
          day: 'numeric',
          month: 'numeric',
          timeZone: familyTimeZone,
        }).format(new Date(`${day}T12:00:00+07:00`))

export const dueText = (
  { dueOn, late }: { dueOn: string; late: boolean },
  locale: string,
  c: ProgressCopy,
) => c.homework[late ? 'overdue' : 'due'](dayName(dueOn, locale, c))

/** The area and level of a lesson. */
export const lessonFacts = (
  { domain, level }: Pick<HomeworkLesson, 'domain' | 'level'>,
  c: ProgressCopy,
) =>
  [c.areas[domain], level && `${c.homework.level} ${level}`]
    .filter(Boolean)
    .join(' · ')
