// @vitest-environment jsdom
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import { reportForm, startAnswers } from './report/report-form'
import { reportWord } from './report/report-word'
import { createWeekApi } from './week-api'
import { weekCopy } from './week.copy'
import { WeekPage, WeeksPage } from './index'

beforeEach(() => {
  // Sunday, 10:00 in Vietnam.
  vi.useFakeTimers({
    now: new Date('2026-12-27T03:00:00Z'),
    shouldAdvanceTime: true,
  })
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open')
  }
  window.scrollTo = vi.fn()
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

const slot = {
  id: 'slot',
  kind: 'STUDY',
  title: 'Synthetic study',
  days: [7],
  starts_at: '19:00',
  ends_at: '19:30',
  state: 'PLANNED',
}
const answer = {
  student_id: 'child',
  display_name: 'Synthetic Student',
  school_grade: 'GRADE_6',
  now: '2026-12-27T10:00',
  starts_on: '2026-12-21',
  first_week: '2026-12-21',
  days: Array.from({ length: 7 }, (_, index) => ({
    date: `2026-12-${21 + index}`,
    studied: index === 0,
    slots: index === 6 ? [slot] : [],
  })),
  numbers: {
    study_days: 1,
    lessons: 2,
    answers: 10,
    correct_answers: 8,
    words_answered: 5,
    stars: 6,
  },
  report: {
    form: 'FULL',
    status: 'OPEN',
    handing_in: 'OPEN',
    answers: null as Record<string, unknown> | null,
    file_name: null,
    guardian_note: null,
    noted_by_name: null,
    goals: [{ task: 'Learn 20 words', day: 'Friday', done_when: '' }],
  },
  past: [],
}
const server = (data: unknown) => {
  const posts: [path: string, body: Record<string, unknown>][] = []
  const request = vi.fn(async (path: string, init?: RequestInit) => {
    if (init?.method === 'POST')
      posts.push([path, JSON.parse(String(init.body))])
    return { data }
  })
  return { request: request as unknown as AuthorizedApiRequest, posts }
}
const page = (
  role: 'STUDENT' | 'GUARDIAN' | 'ADMIN',
  param: string,
  data: unknown = answer,
) => {
  const { request, posts } = server(data)
  render(<WeekPage request={request} locale="en" param={param} role={role} />)
  return posts
}
const user = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

it('adds English time to the timetable', async () => {
  const u = user()
  const posts = page('STUDENT', '')
  await u.click(await screen.findByRole('button', { name: 'Add' }))
  const dialog = within(screen.getByRole('dialog'))
  await u.click(dialog.getByRole('button', { name: 'Sunday' }))
  await u.click(dialog.getByRole('button', { name: 'Save' }))
  expect(dialog.getByRole('alert').textContent).toMatch(/at least one day/)
  await u.click(dialog.getByRole('button', { name: 'Monday' }))
  await u.click(dialog.getByRole('combobox', { name: /From/ }))
  await u.click(dialog.getByRole('option', { name: '20:15' }))
  await u.click(dialog.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(posts).toHaveLength(1))
  expect(posts[0]).toEqual([
    'student/timetable',
    {
      id: null,
      kind: 'STUDY',
      title: 'Learn English',
      days: [1],
      starts_at: '20:15',
      ends_at: '20:45',
    },
  ])
})

it('keeps a draft by itself and hands the report in', async () => {
  const u = user()
  const posts = page('STUDENT', 'report')
  await u.click(await screen.findByRole('button', { name: 'Hand in' }))
  expect(screen.getByRole('alert').textContent).toMatch(/The week in short/)
  expect(posts).toEqual([])
  await u.type(screen.getByLabelText('The week in short'), 'A good week.')
  await waitFor(() => expect(posts).toHaveLength(1), { timeout: 3000 })
  expect(posts[0]).toMatchObject([
    'student/weekly-reports/2026-12-21',
    {
      submit: false,
      answers: {
        summary: 'A good week.',
        goals: [{ task: 'Learn 20 words · Friday', status: null }],
      },
    },
  ])
  await u.click(screen.getByRole('button', { name: 'Hand in' }))
  await waitFor(() => expect(posts.at(-1)![1].submit).toBe(true))
})

it('lets a parent read and comment, and an administrator only read', async () => {
  const u = user()
  const done = {
    ...answer,
    report: {
      ...answer.report,
      status: 'HANDED_IN',
      answers: {
        summary: 'A good week.',
        days: [{ did: 'Unit 3', minutes: 30, result: '', note: '' }],
      },
    },
  }
  const posts = page('GUARDIAN', 'child/report/2026-12-21', done)
  expect(await screen.findByText('A good week.')).toBeTruthy()
  expect(screen.getByText(/Unit 3 · 30 min/)).toBeTruthy()
  await u.type(screen.getByLabelText('Your comment'), 'Well done')
  await u.click(screen.getByRole('button', { name: 'Send' }))
  await waitFor(() =>
    expect(posts).toEqual([
      [
        'guardian/students/child/weekly-reports/2026-12-21/note',
        { note: 'Well done' },
      ],
    ]),
  )
  cleanup()
  page('ADMIN', 'child/report/2026-12-21', done)
  await screen.findByText('A good week.')
  expect(screen.queryByLabelText('Your comment')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Add' })).toBeNull()
})

it('lists the weeks of all students', async () => {
  const { request } = server({
    now: answer.now,
    starts_on: answer.starts_on,
    students: [
      {
        student_id: 'child',
        display_name: 'Synthetic Student',
        school_grade: null,
        study_days: 1,
        days: answer.days.map((day) => ({
          date: day.date,
          studied: day.studied,
          states: day.slots.map((item) => item.state),
        })),
        report_status: 'MISSING',
      },
    ],
  })
  render(<WeeksPage request={request} locale="en" />)
  const row = await screen.findByRole('link', { name: /Synthetic Student/ })
  expect(row.getAttribute('href')).toBe('#/week/child/timetable/2026-12-21')
  expect(row.textContent).toContain('0/1 study times')
  expect(row.textContent).toContain('No report')
})

it('writes the Word form with what is known', async () => {
  const { request } = server(answer)
  const week = await createWeekApi(request, 'student').week('')
  const answers = {
    ...startAnswers(reportForm('FULL', 'vi'), null, week.report.goals),
    summary: 'Tuần <này> & vui\u0000',
  }
  const file = new TextDecoder().decode(
    reportWord(week, answers, 'vi', weekCopy('vi')),
  )
  expect(file.startsWith('PK\u0003\u0004')).toBe(true)
  for (const part of [
    'word/document.xml',
    'Báo cáo tuần 52',
    'Synthetic Student',
    'Tuần &lt;này&gt; &amp; vui<',
    'Learn 20 words · Friday',
    'Đạt / Một phần / Chưa',
    'Nhận xét của phụ huynh',
  ])
    expect(file).toContain(part)
})
