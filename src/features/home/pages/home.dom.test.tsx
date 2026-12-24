// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { schoolGrades } from '../../../shared/i18n/school-grade'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { AppError } from '../../../shared/errors/app-error'
import { AdminHomePage } from './AdminHomePage'
import { StudentHomePage } from './StudentHomePage'

afterEach(cleanup)
const noHomework = { data: { open: [], finished: [] } }
const answer = (body: unknown) =>
  vi.fn(async (path: string) =>
    path === 'student/homework' ? noHomework : body,
  ) as unknown as AuthorizedApiRequest
const day = {
  date: '2027-01-02',
  lessons_completed: 1,
  answers: 8,
  correct_answers: 7,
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
const home = (extra: object) => ({
  data: {
    student_id: 's',
    display_name: 'An',
    school_grade: 'GRADE_3',
    placement_state: 'REQUIRED',
    next_step: 'PLACEMENT',
    plan: { actions: [] },
    activity: { today: day, streak_days: 0, days: [day], last_active_on: null },
    rewards,
    words_due: 0,
    lessons: { completed: 0, available: 3 },
    mastery: { learning: 0, needs_review: 0, mastered: 0 },
    ...extra,
  },
})
const action = (id: string, extra: object) => ({
  id,
  action_type: 'LESSON',
  reason_code: 'NEXT_STEP',
  roadmap_item_id: 'item',
  session_id: null,
  title_en: `Lesson ${id}`,
  title_vi: `Bài ${id}`,
  level: 2,
  due_count: null,
  ...extra,
})
const homework = (title: string, extra: object) => ({
  id: `homework-${title}`,
  skill_id: `skill-${title}`,
  lesson_version_id: `lesson-${title}`,
  title_en: title,
  title_vi: title,
  domain: 'VOC',
  level: 2,
  due_on: '2027-01-03',
  quiz: null,
  finished_at: null,
  locked: false,
  late: false,
  roadmap_item_id: null,
  session_id: null,
  ...extra,
})
const showHome = (request: AuthorizedApiRequest) =>
  render(<StudentHomePage request={request} locale="en" displayName="An" />)

it.each([
  [{}, 'Take the placement test'],
  [{ placement_state: 'IN_PROGRESS' }, 'Continue the placement test'],
  [{ next_step: 'WAITING_RESULT' }, 'See your placement result'],
  [{ next_step: 'UNDER_REVIEW' }, 'See your placement result'],
])('sends the student to the placement test for %o', async (data, title) => {
  showHome(answer(home(data)))
  expect(await screen.findByText(title)).toBeDefined()
  expect(screen.getByRole('link').getAttribute('href')).toBe('#/placement')
})

it.each([null, ...schoolGrades])('opens for the grade %s', async (grade) => {
  showHome(answer(home({ school_grade: grade })))
  expect(await screen.findByText('Take the placement test')).toBeDefined()
})

it.each([
  ['PLACEMENT_NOT_OPEN', 'The placement test is not open yet'],
  ['NO_LESSONS', 'Your lessons are being prepared'],
  ['LEARN', 'All done for today'],
])('explains why there is nothing to open for %s', async (next_step, title) => {
  showHome(answer(home({ next_step })))
  expect(await screen.findByText(title)).toBeDefined()
  expect(screen.queryByRole('link')).toBeNull()
})

it('opens each action of the daily plan at the right place', async () => {
  const user = userEvent.setup()
  const request = vi.fn(async (path: string) =>
    path === 'student/homework'
      ? {
          data: {
            open: [
              homework('Colours', { roadmap_item_id: 'colours' }),
              // The plan leads to this one as well.
              homework('one', { roadmap_item_id: 'item', late: true }),
              homework('Later', { locked: true }),
            ],
            finished: [],
          },
        }
      : path === 'student/home'
        ? home({
            next_step: 'LEARN',
            plan: {
              actions: [
                action('one', {}),
                action('two', { action_type: 'QUIZ', session_id: 'kept' }),
                action('due', {
                  action_type: 'REVIEW',
                  title_en: null,
                  title_vi: null,
                  level: null,
                  due_count: 2,
                }),
              ],
            },
          })
        : {
            data: {
              session_id: 'new',
              status: 'IN_PROGRESS',
              lesson: {
                title_en: 'L',
                title_vi: 'L',
                summary_en: 'S',
                summary_vi: 'S',
                content_payload: { sections: [] },
              },
            },
          },
  )
  showHome(request as unknown as AuthorizedApiRequest)
  await screen.findByText('Homework: Colours')
  screen.getByRole('button', { name: /^Homework: one.*Overdue since/ })
  expect(screen.queryByText(/Lesson one|Later/)).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Start' }))
  await waitFor(() => expect(window.location.hash).toBe('#/lesson/new'))
  await user.click(
    screen.getByRole('button', { name: /Take the quiz: Lesson two/ }),
  )
  expect(window.location.hash).toBe('#/lesson/kept/quiz')
  expect(
    screen
      .getByRole('link', { name: /2 questions are waiting/ })
      .getAttribute('href'),
  ).toBe('#/review')
  window.location.hash = ''
})

it('counts the people in use and offers a retry when loading fails', async () => {
  const row = (id: string, role: string, account_status = 'ACTIVE') => ({
    profile_id: id,
    role,
    display_name: id,
    email: null,
    account_status,
    placement_state: role === 'STUDENT' ? 'REQUIRED' : null,
  })
  const request = answer({
    data: [
      row('a', 'STUDENT'),
      row('b', 'STUDENT', 'SUSPENDED'),
      row('c', 'GUARDIAN'),
      row('d', 'ADMIN'),
    ],
    meta: { next_cursor: null },
  })
  const view = render(
    <AdminHomePage request={request} locale="vi-VN" displayName="Lan" />,
  )
  await screen.findByText('Chưa làm bài đầu vào')
  expect(
    [...view.container.querySelectorAll('li')].map((item) => item.textContent),
  ).toEqual(['Học sinh2', 'Phụ huynh1', 'Chưa làm bài đầu vào2'])
  cleanup()
  const broken = vi
    .fn()
    .mockRejectedValue(new AppError('retryable-dependency', 'private'))
  render(
    <AdminHomePage
      request={broken as unknown as AuthorizedApiRequest}
      locale="en"
      displayName="Lan"
    />,
  )
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeDefined()
})

it('shows the goal of the day and lets the student change it', async () => {
  const user = userEvent.setup()
  let goal = 10
  let fail = true
  const request = vi.fn(async (path: string, init?: RequestInit) => {
    if (path === 'student/daily-goal') {
      if (fail) throw new AppError('unknown', 'private')
      goal = JSON.parse(init!.body as string).points
      return { data: { points: goal } }
    }
    if (path === 'student/homework') return noHomework
    const today = { ...day, goal, goal_reached: 8 >= goal }
    return home({
      next_step: 'LEARN',
      activity: {
        today,
        streak_days: 1,
        days: [today],
        last_active_on: null,
      },
    })
  })
  showHome(request as unknown as AuthorizedApiRequest)
  await screen.findByText('8 / 10 points')
  await user.click(screen.getByRole('button', { name: 'Change the goal' }))
  await user.click(screen.getByLabelText(/Easy/))
  await screen.findByText(/The goal was not changed/)
  fail = false
  await user.click(screen.getByLabelText(/Easy/))
  await screen.findByText('Goal reached!')
  screen.getByText('8 / 5 points')
})
