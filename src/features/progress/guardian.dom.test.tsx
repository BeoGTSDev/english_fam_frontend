// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import { AppError } from '../../shared/errors/app-error'
import { GuardianStudentPage, GuardianStudentsPage } from './index'

afterEach(cleanup)
const server = (answers: Record<string, unknown>) =>
  vi.fn(async (path: string) => {
    if (!(path in answers)) throw new AppError('not-found', 'private')
    return { data: answers[path] }
  }) as unknown as AuthorizedApiRequest
const student = (id: string, extra: object = {}) => ({
  student_id: id,
  display_name: `Child ${id}`,
  school_grade: 'GRADE_3',
  next_step: 'LEARN',
  streak_days: 2,
  last_active_on: '2027-01-02',
  alert_count: 0,
  ...extra,
})
const showList = (students: unknown[]) =>
  render(
    <GuardianStudentsPage
      request={server({ 'guardian/students': students })}
      locale="en"
      displayName="Lan"
    />,
  )

it('lists linked students with what matters first', async () => {
  showList([
    student('a'),
    student('b', {
      school_grade: null,
      next_step: 'PLACEMENT',
      streak_days: 0,
      last_active_on: null,
      alert_count: 1,
    }),
  ])
  const links = await screen.findAllByRole('link')
  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    '#/student/a',
    '#/student/b',
  ])
  expect(links[0]!.textContent).toContain('On track')
  expect(links[1]!.textContent).toContain('1 thing to notice')
  expect(links[1]!.textContent).toContain('Has not studied yet')
})

it('explains what to do when no student is linked', async () => {
  showList([])
  await screen.findByText('No student is linked to you yet')
})

const day = {
  date: '2027-01-02',
  lessons_completed: 0,
  answers: 4,
  correct_answers: 1,
}
const activity = {
  today: day,
  streak_days: 1,
  days: [day],
  last_active_on: '2027-01-02',
}
const base = 'guardian/students/a'
const answers = {
  [`${base}/overview`]: {
    ...student('a'),
    placement_state: 'OVERRIDDEN',
    plan: { actions: [] },
    activity,
    lessons: { completed: 1, available: 2 },
    mastery: { learning: 1, needs_review: 0, mastered: 0 },
  },
  [`${base}/alerts`]: {
    alerts: [
      {
        code: 'LOW_ACCURACY',
        severity: 'WARNING',
        days: null,
        count: 1,
        skills: [{ skill_id: 's', name_en: 'Articles', name_vi: 'Mạo từ' }],
      },
    ],
  },
  [`${base}/assessments`]: {
    placements: [{ started_at: '2027-01-01T01:00:00Z', status: 'NOT_COUNTED' }],
    quizzes: [
      {
        kind: 'QUIZ',
        title_en: 'A and the',
        title_vi: 'A và the',
        question_count: 4,
        correct_count: 4,
        passed: true,
        submitted_at: '2027-01-02T20:00:00Z',
      },
    ],
  },
  [`${base}/progress`]: { activity, domains: [], skills: [] },
  [`${base}/ability`]: {
    state: 'NOT_ASSESSED',
    assessed_at: null,
    domains: [],
  },
  [`${base}/curriculum-coverage`]: { school_grade: null, grades: [] },
}

it('shows alerts, results and progress of one student', async () => {
  render(
    <GuardianStudentPage request={server(answers)} locale="en-GB" param="a" />,
  )
  await screen.findByText(/One skill is hard at the moment.*Articles\./)
  expect(screen.getByText('Quiz: A and the')).toBeDefined()
  // 20:00 UTC is already the next day for the family.
  expect(screen.getByText(/03\/01\/2027 · 4 of 4 correct/)).toBeDefined()
  expect(screen.getByText(/Not counted; can be taken again/)).toBeDefined()
  expect(screen.getByText('No placement result yet.')).toBeDefined()
})

it('shows nothing about a student who is not linked', async () => {
  render(<GuardianStudentPage request={server({})} locale="en" param="x" />)
  await screen.findByRole('button', { name: 'Try again' })
  expect(screen.queryByText('Skills')).toBeNull()
})
