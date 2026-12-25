import { addDays, shortDate, weekNumber } from '../../../shared/i18n/week'
import { gradeName } from '../../../shared/i18n/school-grade'
import { languageOf } from '../../../shared/i18n/language'
import type { Week } from '../week-api'
import type { WeekCopy } from '../week.copy'
import {
  reportForm,
  rowName,
  valueText,
  type Answers,
  type Line,
} from './report-form'
import { buildWord, type WordPart } from './word-file'

export const weekNumbers = ({ numbers }: Week, c: WeekCopy) =>
  [
    [c.studyDays, `${numbers.studyDays}/7`],
    [c.lessons, numbers.lessons],
    [c.right, `${numbers.correct}/${numbers.answers}`],
    [c.stars, numbers.stars],
  ] as const

/** The form of this week, with what the app knows and what is written so far. */
export const reportWord = (
  week: Week,
  answers: Answers,
  locale: string,
  c: WeekCopy,
): Uint8Array => {
  // The short form fits on one page.
  const lines = week.report.form === 'YOUNG' ? 2 : 3
  const parts: WordPart[] = [
    {
      kind: 'title',
      text: `${c.weeklyReport} ${weekNumber(week.startsOn)}`,
    },
    {
      widths: [18, 32, 18, 32],
      rows: [
        [
          c.student,
          week.name,
          c.weekLine,
          `${shortDate(locale, week.startsOn)} – ${shortDate(locale, addDays(week.startsOn, 6))}`,
        ],
        [
          c.grade,
          week.grade ? gradeName(week.grade, languageOf(locale)) : '',
          c.timetable,
          c.sessions(...studyTimes(week.days)),
        ],
      ],
    },
    { kind: 'hint', text: ` \n${c.wordHint}` },
    {
      widths: [25, 25, 25, 25],
      head: weekNumbers(week, c).map(([name]) => name),
      rows: [weekNumbers(week, c).map(([, value]) => String(value))],
    },
  ]
  reportForm(week.report.form, locale).forEach((section, index) => {
    parts.push({ kind: 'heading', text: `${index + 1}. ${section.title}` })
    const value = answers[section.key]
    if (section.kind === 'long')
      parts.push({ widths: [100], rows: [[String(value ?? '')]], lines })
    else if (section.kind === 'words')
      parts.push({
        widths: Array.from({ length: section.most }, () => 100 / section.most),
        rows: [value as string[]],
      })
    else {
      const filled = value as Line[]
      const empty = section.rows === 'open' ? Math.max(0, 3 - filled.length) : 0
      parts.push({
        widths: [
          section.rows === 'days' ? 18 : 0,
          ...section.fields.map((field) => field.width),
        ].filter(Boolean),
        head: [
          ...(section.rows === 'days' ? [''] : []),
          ...section.fields.map((field) => field.label),
        ],
        rows: [...filled, ...Array<Line>(empty).fill({})].map((line, row) => [
          ...(section.rows === 'days'
            ? [rowName(section, row, week.startsOn, locale)]
            : []),
          ...section.fields.map(
            (field) =>
              valueText(field, line[field.key]) ||
              // On paper one of them is circled.
              (field.options ?? []).map(([, name]) => name).join(' / '),
          ),
        ]),
      })
    }
  })
  parts.push(
    { kind: 'heading', text: c.parent },
    { widths: [100], rows: [['']], lines },
  )
  return buildWord(parts)
}

/** How many of the English times that are over were used, and how many there are. */
export const studyTimes = (
  days: readonly {
    slots?: Week['days'][number]['slots']
    states?: readonly string[]
  }[],
): [done: number, all: number] => {
  const states = days.flatMap(
    (day) => day.states ?? day.slots!.flatMap((slot) => slot.state ?? []),
  )
  return [states.filter((state) => state === 'DONE').length, states.length]
}
