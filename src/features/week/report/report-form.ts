import { languageOf } from '../../../shared/i18n/language'
import { addDays, shortDate } from '../../../shared/i18n/week'

type Value = string | number | string[] | null
export type Line = Record<string, Value>
/** By the names the server knows; see its weekly-report.policy. */
export type Answers = Record<string, string | string[] | Line[]>
export interface Goal {
  task: string
  day: string
  done_when: string
}

export interface FormField {
  key: string
  label: string
  kind: 'line' | 'long' | 'minutes' | 'one' | 'some'
  options?: readonly (readonly [code: string, text: string])[]
  /** Share of the table in the Word file, in percent. */
  width: number
}
export type FormSection = { key: string; title: string } & (
  | { kind: 'long'; required?: boolean }
  | { kind: 'words'; most: number }
  | {
      kind: 'rows'
      /** One line for each day, or as many as are needed. */
      rows: 'days' | 'open'
      most: number
      fields: FormField[]
    }
)

/** Both forms in one place: the page and the Word file are made from this. */
export const reportForm = (
  form: 'YOUNG' | 'FULL',
  locale: string,
): FormSection[] => {
  const t = (vi: string, en: string) => (languageOf(locale) === 'vi' ? vi : en)
  const minutes = (width: number): FormField => ({
    key: 'minutes',
    label: t('Số phút', 'Minutes'),
    kind: 'minutes',
    width,
  })
  if (form === 'YOUNG')
    return [
      {
        key: 'days',
        title: t('Mỗi ngày em học gì', 'What I did each day'),
        kind: 'rows',
        rows: 'days',
        most: 7,
        fields: [
          {
            key: 'skills',
            label: t('Đã học', 'I did'),
            kind: 'some',
            options: [
              ['WORDS', t('Từ mới', 'New words')],
              ['LISTENING', t('Nghe', 'Listening')],
              ['SPEAKING', t('Nói', 'Speaking')],
              ['READING', t('Đọc', 'Reading')],
              ['WRITING', t('Viết', 'Writing')],
            ],
            width: 48,
          },
          minutes(12),
          {
            key: 'feeling',
            label: t('Em thấy', 'It was'),
            kind: 'one',
            options: [
              ['HAPPY', t('Vui', 'Fun')],
              ['OK', t('Vừa', 'OK')],
              ['HARD', t('Khó', 'Hard')],
            ],
            width: 22,
          },
        ],
      },
      {
        key: 'words',
        title: t('5 từ em nhớ nhất', '5 words I remember best'),
        kind: 'words',
        most: 5,
      },
      {
        key: 'best',
        title: t('Tuần này em làm tốt nhất', 'What I did best this week'),
        kind: 'long',
      },
      {
        key: 'hard',
        title: t('Em thấy khó khi', 'It was hard to'),
        kind: 'long',
      },
      {
        key: 'next',
        title: t('Tuần tới em muốn', 'Next week I want to'),
        kind: 'long',
      },
    ]
  const task = (width: number): FormField => ({
    key: 'task',
    label: t('Việc', 'Task'),
    kind: 'line',
    width,
  })
  return [
    {
      key: 'summary',
      title: t('Tóm tắt tuần', 'The week in short'),
      kind: 'long',
      required: true,
    },
    {
      key: 'days',
      title: t('Nhật ký từng ngày', 'Day by day'),
      kind: 'rows',
      rows: 'days',
      most: 7,
      fields: [
        {
          key: 'did',
          label: t('Đã học và làm gì', 'What I learned and did'),
          kind: 'long',
          width: 34,
        },
        minutes(10),
        {
          key: 'result',
          label: t('Kết quả', 'Result'),
          kind: 'line',
          width: 18,
        },
        {
          key: 'note',
          label: t('Khó khăn, ghi chú', 'Problems, notes'),
          kind: 'line',
          width: 20,
        },
      ],
    },
    {
      key: 'goals',
      title: t('Mục tiêu tuần này', 'Goals of this week'),
      kind: 'rows',
      rows: 'open',
      most: 8,
      fields: [
        task(44),
        {
          key: 'status',
          label: t('Kết quả', 'Result'),
          kind: 'one',
          options: [
            ['DONE', t('Đạt', 'Done')],
            ['PARTLY', t('Một phần', 'Partly')],
            ['NOT_DONE', t('Chưa', 'Not yet')],
          ],
          width: 20,
        },
        { key: 'why', label: t('Vì sao', 'Why'), kind: 'line', width: 36 },
      ],
    },
    { key: 'good', title: t('Điều làm tốt', 'What went well'), kind: 'long' },
    {
      key: 'hard',
      title: t('Khó khăn và cách xử lý', 'Problems and what I did about them'),
      kind: 'long',
    },
    {
      key: 'plan',
      title: t('Kế hoạch tuần tới', 'Plan for next week'),
      kind: 'rows',
      rows: 'open',
      most: 8,
      fields: [
        task(44),
        { key: 'day', label: t('Ngày', 'Day'), kind: 'line', width: 18 },
        {
          key: 'done_when',
          label: t('Thế nào là đạt', 'Done when'),
          kind: 'line',
          width: 38,
        },
      ],
    },
  ]
}

export const emptyLine = (fields: readonly FormField[]): Line =>
  Object.fromEntries(
    fields.map(({ key, kind }) => [
      key,
      kind === 'some' ? [] : kind === 'one' || kind === 'minutes' ? null : '',
    ]),
  )

/** What was saved, with an empty place for all that is still missing. */
export const startAnswers = (
  sections: readonly FormSection[],
  saved: Answers | null,
  goals: readonly Goal[],
): Answers =>
  Object.fromEntries(
    sections.map((section) => {
      const value = saved?.[section.key]
      if (section.kind === 'long') return [section.key, value ?? '']
      const items = (value ?? []) as unknown[]
      if (section.kind === 'words')
        return [
          section.key,
          Array.from(
            { length: section.most },
            (_, index) => (items[index] as string) ?? '',
          ),
        ]
      if (items.length) return [section.key, items as Line[]]
      const empty = emptyLine(section.fields)
      return [
        section.key,
        section.rows === 'days'
          ? Array.from({ length: 7 }, () => empty)
          : section.key === 'goals' && goals.length
            ? goals.map((goal) => ({
                ...empty,
                task: [goal.task, goal.day]
                  .filter(Boolean)
                  .join(' · ')
                  .slice(0, 200),
              }))
            : [empty],
      ]
    }),
  )

/** The words for one value, such as the name of a choice. */
export const valueText = (field: FormField, value: Value | undefined) => {
  const name = (code: string) =>
    field.options?.find(([option]) => option === code)?.[1] ?? code
  return Array.isArray(value)
    ? value.map(name).join(', ')
    : value === null || value === undefined
      ? ''
      : field.kind === 'one'
        ? name(String(value))
        : String(value)
}
/** Whether anything is written or chosen in a line, or in all the answers. */
export const isFilled = (value: unknown): boolean =>
  typeof value === 'object' && value !== null
    ? Object.values(value).some(isFilled)
    : value !== null && value !== ''
export const rowName = (
  section: Extract<FormSection, { kind: 'rows' }>,
  index: number,
  start: string,
  locale: string,
) =>
  section.rows === 'days'
    ? shortDate(locale, addDays(start, index), 'long')
    : String(index + 1)
