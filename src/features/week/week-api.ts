import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import {
  count,
  invalid,
  list,
  nullable,
  oneOf,
  record,
  text,
} from '../../shared/api/parse'
import { schoolGrades, type SchoolGrade } from '../../shared/i18n/school-grade'
import type { Answers, Goal } from './report/report-form'

export interface SlotInput {
  kind: 'STUDY' | 'BUSY'
  title: string
  /** 1 is Monday. */
  days: number[]
  starts_at: string
  ends_at: string
}
export type SlotState = 'DONE' | 'MISSED' | 'PLANNED'
export type Slot = SlotInput & { id: string; state: SlotState | null }
export interface WeekDay {
  date: string
  studied: boolean
  slots: Slot[]
}
export const reportStatuses = [
  'OPEN',
  'HANDED_IN',
  'HANDED_IN_LATE',
  'MISSING',
] as const
export type ReportStatus = (typeof reportStatuses)[number]
export interface Week {
  studentId: string
  name: string
  grade: SchoolGrade | null
  /** Vietnam time, such as 2026-12-25T19:30. */
  now: string
  startsOn: string
  firstWeek: string
  days: WeekDay[]
  numbers: {
    studyDays: number
    lessons: number
    answers: number
    correct: number
    words: number
    stars: number
  }
  report: {
    form: 'YOUNG' | 'FULL'
    status: ReportStatus
    handingIn: 'NOT_YET' | 'OPEN' | 'LATE' | 'CLOSED'
    answers: Answers | null
    fileName: string | null
    note: string | null
    notedBy: string | null
    goals: Goal[]
  }
  past: { startsOn: string; status: ReportStatus; noted: boolean }[]
}
export interface StudentWeek {
  id: string
  name: string
  grade: SchoolGrade | null
  studyDays: number
  days: { date: string; studied: boolean; states: SlotState[] }[]
  reportStatus: ReportStatus | null
}

const states = ['DONE', 'MISSED', 'PLANNED'] as const
const flag = (value: unknown): boolean =>
  typeof value === 'boolean' ? value : invalid()
const words = (value: unknown): string =>
  typeof value === 'string' ? value : invalid()
const grade = (value: unknown) =>
  nullable(value, (item) => oneOf<SchoolGrade>(item, schoolGrades))
const status = (value: unknown) => oneOf(value, reportStatuses)
const slot = (value: unknown): Slot => {
  const row = record(value)
  return {
    id: text(row.id),
    kind: oneOf(row.kind, ['STUDY', 'BUSY']),
    title: text(row.title),
    days: list(row.days).map(count),
    starts_at: text(row.starts_at),
    ends_at: text(row.ends_at),
    state: nullable(row.state, (item) => oneOf(item, states)),
  }
}
const week = (value: unknown): Week => {
  const row = record(value)
  const numbers = record(row.numbers)
  const report = record(row.report)
  return {
    studentId: text(row.student_id),
    name: words(row.display_name),
    grade: grade(row.school_grade),
    now: text(row.now),
    startsOn: text(row.starts_on),
    firstWeek: text(row.first_week),
    days: list(row.days).map((item) => {
      const day = record(item)
      return {
        date: text(day.date),
        studied: flag(day.studied),
        slots: list(day.slots).map(slot),
      }
    }),
    numbers: {
      studyDays: count(numbers.study_days),
      lessons: count(numbers.lessons),
      answers: count(numbers.answers),
      correct: count(numbers.correct_answers),
      words: count(numbers.words_answered),
      stars: count(numbers.stars),
    },
    report: {
      form: oneOf(report.form, ['YOUNG', 'FULL']),
      status: status(report.status),
      handingIn: oneOf(report.handing_in, [
        'NOT_YET',
        'OPEN',
        'LATE',
        'CLOSED',
      ]),
      // The server has checked every field of the form.
      answers: nullable(report.answers, (item) => record(item) as Answers),
      fileName: nullable(report.file_name, text),
      note: nullable(report.guardian_note, text),
      notedBy: nullable(report.noted_by_name, text),
      goals: list(report.goals).map((item) => {
        const goal = record(item)
        return {
          task: text(goal.task),
          day: words(goal.day),
          done_when: words(goal.done_when),
        }
      }),
    },
    past: list(row.past).map((item) => {
      const past = record(item)
      return {
        startsOn: text(past.starts_on),
        status: status(past.status),
        noted: flag(past.noted),
      }
    }),
  }
}

/** Where the week of a student is, seen by that student, a parent or an Admin. */
export const weekBase = (
  role: 'STUDENT' | 'GUARDIAN' | 'ADMIN',
  studentId: string,
) =>
  role === 'STUDENT'
    ? 'student'
    : `${role === 'ADMIN' ? 'admin' : 'guardian'}/students/${encodeURIComponent(studentId)}`

export function createWeekApi(
  request: AuthorizedApiRequest,
  base: string,
  signal?: AbortSignal,
) {
  const get = async (path: string) =>
    record(await request(path, { signal })).data
  const send = (path: string, body: object) =>
    request(`${base}/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  const from = (start: string) => (start ? `?start=${start}` : '')
  return {
    week: async (start: string) =>
      week(await get(`${base}/week${from(start)}`)),
    saveSlot: (id: string | null, input: SlotInput) =>
      send('timetable', { ...input, id }),
    removeSlot: (id: string) =>
      send(`timetable/${encodeURIComponent(id)}/remove`, {}),
    /** Without `file` the one that is there stays; null takes it away. */
    saveReport: (
      start: string,
      input: {
        answers: Answers
        submit: boolean
        file?: { name: string; content: string } | null
      },
    ) => send(`weekly-reports/${start}`, input),
    note: (start: string, note: string) =>
      send(`weekly-reports/${start}/note`, { note }),
    file: async (start: string) => {
      const row = record(await get(`${base}/weekly-reports/${start}/file`))
      const bytes = Uint8Array.from(atob(text(row.content)), (char) =>
        char.charCodeAt(0),
      )
      return { name: text(row.name), content: bytes }
    },
    all: async (start: string) => {
      const row = record(await get(`admin/weeks${from(start)}`))
      return {
        now: text(row.now),
        startsOn: text(row.starts_on),
        students: list(row.students).map((item): StudentWeek => {
          const student = record(item)
          return {
            id: text(student.student_id),
            name: words(student.display_name),
            grade: grade(student.school_grade),
            studyDays: count(student.study_days),
            days: list(student.days).map((value) => {
              const day = record(value)
              return {
                date: text(day.date),
                studied: flag(day.studied),
                states: list(day.states).map((state) => oneOf(state, states)),
              }
            }),
            reportStatus: nullable(student.report_status, status),
          }
        }),
      }
    },
  }
}
export type WeekApi = ReturnType<typeof createWeekApi>
