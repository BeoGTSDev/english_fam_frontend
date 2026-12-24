// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import { StudentProgressPage } from './index'

afterEach(cleanup)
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
const domain = (code: string, lesson_count: number) => ({
  domain: code,
  skill_count: 5,
  lesson_count,
  mastered: 0,
  learning: lesson_count ? 1 : 0,
  needs_review: 0,
  not_learned: 4,
})
const outcome = (code: string, status: string, lesson_available: boolean) => ({
  outcome_code: code,
  statement_en: `Outcome ${code}`,
  statement_vi: `Mục tiêu ${code}`,
  status,
  skill_count: 1,
  mastered_count: 0,
  lesson_available,
})
const answers: Record<string, unknown> = {
  'student/progress': {
    activity: { today: day, streak_days: 3, days: [day], last_active_on: null },
    rewards,
    domains: [domain('GRM', 5), domain('SPK', 0)],
    skills: [
      {
        skill_id: 's',
        name_en: 'Articles',
        name_vi: 'Mạo từ',
        domain: 'GRM',
        state: 'LEARNING',
        recent_accuracy: 0.75,
        observation_count: 4,
      },
    ],
  },
  'student/ability': {
    state: 'VERIFIED',
    session_id: 'x',
    assessed_at: '2027-01-01T00:00:00Z',
    domains: [
      {
        domain: 'READING',
        ability_band: 'A1.2',
        confidence_status: 'MEDIUM',
        coverage_complete: true,
      },
    ],
  },
  'student/assessments': {
    placements: [],
    practice_tests: [
      {
        kind: 'SHORT',
        level: 3,
        question_count: 15,
        correct_count: 12,
        submitted_at: '2027-01-01T02:00:00Z',
      },
    ],
    quizzes: [
      {
        kind: 'QUIZ',
        title_en: 'A and the',
        title_vi: 'A và the',
        question_count: 4,
        correct_count: 2,
        passed: false,
        submitted_at: '2027-01-02T02:00:00Z',
      },
    ],
  },
  'student/curriculum-coverage': {
    school_grade: 'GRADE_3',
    grades: [2, 3].map((grade_number) => ({
      grade_number,
      outcome_count: 2,
      in_progress_count: 1,
      mastered_count: 0,
      outcomes: [
        outcome(`${grade_number}a`, 'IN_PROGRESS', true),
        outcome(`${grade_number}b`, 'NOT_STARTED', false),
      ],
    })),
  },
}

it('keeps skills, English level and school programme apart', async () => {
  const user = userEvent.setup()
  const request = vi.fn(async (path: string) => ({ data: answers[path] }))
  render(
    <StudentProgressPage
      request={request as unknown as AuthorizedApiRequest}
      locale="en"
    />,
  )
  await screen.findAllByText('3 days in a row')
  expect(screen.getByText('Quiz: A and the')).toBeDefined()
  await user.click(screen.getByRole('button', { name: /^Grammar/ }))
  expect(screen.getByText('75% right · 4 answers')).toBeDefined()
  expect(screen.getByText('Lessons coming later: Speaking.')).toBeDefined()
  expect(screen.getByText('A1.2')).toBeDefined()
  expect(screen.queryByText('Outcome 3a')).toBeNull()
  await user.click(screen.getByRole('button', { name: /School programme/ }))
  expect(screen.getByText('Outcome 3a')).toBeDefined()
  await user.click(screen.getByRole('combobox', { name: /School grade/ }))
  await user.click(screen.getByRole('option', { name: 'Grade 2' }))
  expect(screen.getByText('Outcome 2b')).toBeDefined()
  expect(screen.queryByText('Outcome 3a')).toBeNull()
})

it('offers a retry when a part cannot be read', async () => {
  const request = vi.fn(async () => ({ data: { state: 'SURPRISE' } }))
  render(
    <StudentProgressPage
      request={request as unknown as AuthorizedApiRequest}
      locale="vi-VN"
    />,
  )
  await screen.findByRole('button', { name: 'Thử lại' })
})
