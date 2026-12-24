// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import { dayOf } from '../../shared/i18n/language'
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
  failed_quiz_count: 0,
  open_homework_count: 0,
  overdue_homework_count: 0,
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
      failed_quiz_count: 1,
      open_homework_count: 3,
      overdue_homework_count: 1,
    }),
    student('c', { school_grade: 'ADULT' }),
    student('d', { school_grade: 'PRESCHOOL' }),
  ])
  const links = await screen.findAllByRole('link')
  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    '#/student/a',
    '#/student/b',
    '#/student/c',
    '#/student/d',
  ])
  expect(links[0]!.textContent).toContain('Grade 3')
  expect(links[1]!.textContent).toContain('School grade not set')
  expect(links[2]!.textContent).toContain('Adult')
  expect(links[3]!.textContent).toContain('Preschool')
  expect(links[0]!.textContent).toContain('Last studied on')
  expect(links[1]!.textContent).toContain('1 thing to notice')
  expect(links[1]!.textContent).toContain('2 homework')
  expect(links[1]!.textContent).toContain('1 homework overdue')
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
  texts_handed_in: 0,
  words_answered: 0,
  games_played: 0,
  points: 8,
  goal: 10,
  goal_reached: false,
}
const rewards = {
  stars: 2,
  badges: [
    { code: 'FIRST_LESSON', value: 1, target: 1, earned: true },
    { code: 'STREAK_3', value: 2, target: 3, earned: false },
  ],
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
    rewards,
    words_due: 0,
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
    practice_tests: [
      {
        kind: 'SHORT',
        level: 3,
        question_count: 15,
        correct_count: 12,
        submitted_at: '2027-01-01T00:30:00Z',
      },
    ],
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
      // Failed at first, then passed; and one that is still not passed.
      ...(['A and the', 'Colours'] as const).map((title) => ({
        kind: 'QUIZ',
        title_en: title,
        title_vi: title,
        question_count: 4,
        correct_count: 1,
        passed: false,
        submitted_at: '2027-01-01T20:00:00Z',
      })),
    ],
  },
  [`${base}/progress`]: { activity, rewards, domains: [], skills: [] },
  [`${base}/weeks`]: {
    weeks: [
      {
        starts_on: '2027-01-04',
        ends_on: '2027-01-10',
        study_days: 0,
        stars: 1,
        answers: 5,
        correct_answers: 4,
        texts_handed_in: 1,
        words_answered: 3,
        days: [day],
        lessons: [{ title_en: 'Colours', title_vi: 'Màu sắc' }],
        strong: [{ name_en: 'Numbers', name_vi: 'Số' }],
        to_practise: [],
      },
      {
        starts_on: '2026-12-28',
        ends_on: '2027-01-03',
        study_days: 2,
        stars: 1,
        answers: 5,
        correct_answers: 4,
        texts_handed_in: 1,
        words_answered: 3,
        days: [day],
        lessons: [{ title_en: 'Colours', title_vi: 'Màu sắc' }],
        strong: [{ name_en: 'Numbers', name_vi: 'Số' }],
        to_practise: [],
      },
      {
        starts_on: '2026-12-21',
        ends_on: '2026-12-27',
        study_days: 2,
        stars: 1,
        answers: 5,
        correct_answers: 4,
        texts_handed_in: 1,
        words_answered: 3,
        days: [day],
        lessons: [{ title_en: 'Colours', title_vi: 'Màu sắc' }],
        strong: [{ name_en: 'Numbers', name_vi: 'Số' }],
        to_practise: [],
      },
    ],
  },
  [`${base}/homework`]: { open: [], finished: [] },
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
  screen.getByText(/The quiz “Colours” was not passed yet/)
  expect(screen.queryByText(/The quiz “A and the”/)).toBeNull()
  expect(screen.getAllByText('Quiz: A and the')).toHaveLength(2)
  // 20:00 UTC is already the next day for the family.
  expect(screen.getByText(/03\/01\/2027 · 4 of 4 correct/)).toBeDefined()
  expect(screen.getByText(/Not counted; can be taken again/)).toBeDefined()
  // The week that just began has nothing yet; the one before does.
  screen.getByText('No study in this week.')
  await userEvent.click(screen.getByRole('combobox', { name: /Week/ }))
  screen.getByRole('option', { name: '21/12 – 27/12' })
  await userEvent.click(screen.getByRole('option', { name: 'Last week' }))
  screen.getByText('Colours')
  screen.getByText('Numbers')
  screen.getByText('4/5')
  screen.getByText('1 text handed in')
  expect(screen.getByText('Words reviewed').nextSibling?.textContent).toBe('3')
  expect(screen.queryByText('Needs practice')).toBeNull()
  expect(screen.queryByText('Change the goal')).toBeNull()
})

it('shows nothing about a student who is not linked', async () => {
  render(<GuardianStudentPage request={server({})} locale="en" param="x" />)
  await screen.findByRole('button', { name: 'Try again' })
  expect(screen.queryByText('Skills')).toBeNull()
})

it('sets, moves and removes homework', async () => {
  const user = userEvent.setup()
  const sent: [string, unknown][] = []
  let set: string | null = null
  let failure: AppError | null = new AppError('unknown', 'private')
  const lesson = (id: string, locked = false) => ({
    lesson_version_id: id,
    title_en: `Lesson ${id}`,
    title_vi: `Bài ${id}`,
    domain: 'VOC',
    level: 2,
    locked,
  })
  const item = (id: string, extra: object) => ({
    ...lesson(id),
    id: `homework-${id}`,
    skill_id: id,
    due_on: set,
    quiz: null,
    finished_at: null,
    late: false,
    ...extra,
  })
  const request = vi.fn(async (path: string, init?: RequestInit) => {
    if (init?.method === 'POST') {
      if (failure) throw failure
      const body = JSON.parse(String(init.body)) as { due_on?: string }
      sent.push([path, body])
      set = body.due_on ?? null
      return { data: {} }
    }
    if (path === `${base}/homework`)
      return {
        data: {
          open: set ? [item('one', {})] : [],
          finished: [
            item('old', {
              due_on: '2027-01-01',
              finished_at: '2027-01-02T03:00:00Z',
              late: true,
              quiz: { correct_count: 4, question_count: 5, passed: true },
            }),
          ],
        },
      }
    if (path === `${base}/homework/lessons`)
      return {
        data: {
          lessons: [lesson('two', true), lesson('one')].map((row) => ({
            ...row,
            homework: null,
          })),
        },
      }
    return { data: answers[path as keyof typeof answers] }
  })
  render(
    <GuardianStudentPage
      request={request as unknown as AuthorizedApiRequest}
      locale="en-GB"
      param="a"
    />,
  )
  await screen.findByText('No homework right now')
  screen.getByText(/^Finished .*02\/01 · late · quiz 4\/5$/)
  await user.click(screen.getByRole('button', { name: 'Set homework' }))
  await user.click(await screen.findByRole('checkbox', { name: /Lesson one/ }))
  expect(screen.queryByRole('checkbox', { name: /Lesson two/ })).toBeNull()
  await user.click(screen.getByRole('combobox', { name: /To finish by/ }))
  await user.click(screen.getByRole('option', { name: 'Tomorrow' }))
  // A failed try keeps what was chosen.
  await user.click(screen.getByRole('button', { name: 'Set 1 lesson' }))
  await screen.findByText(/could not be saved/)
  failure = null
  await user.click(screen.getByRole('button', { name: 'Set 1 lesson' }))
  await user.click(await screen.findByRole('button', { name: /Lesson one/ }))
  await user.click(screen.getByRole('combobox', { name: /To finish by/ }))
  await user.click(screen.getByRole('option', { name: 'Today' }))
  await user.click(await screen.findByRole('button', { name: /Due today/ }))
  await user.click(screen.getByRole('button', { name: 'Remove homework' }))
  await screen.findByText('No homework right now')
  const day = (ahead: number) => dayOf(Date.now() + ahead * 864e5)
  expect(sent).toEqual([
    [`${base}/homework`, { lesson_version_ids: ['one'], due_on: day(1) }],
    [`${base}/homework`, { lesson_version_ids: ['one'], due_on: day(0) }],
    ['guardian/homework/homework-one/remove', {}],
  ])
})
