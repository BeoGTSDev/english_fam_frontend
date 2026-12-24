// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import { AppError } from '../../shared/errors/app-error'
import { StudentProfilePage } from './index'

afterEach(cleanup)

const day = {
  date: '2027-01-02',
  lessons_completed: 1,
  answers: 4,
  correct_answers: 3,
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
const home = {
  student_id: 'a',
  display_name: 'An',
  school_grade: 'GRADE_3',
  placement_state: 'COMPLETED',
  next_step: 'LEARN',
  plan: { actions: [] },
  activity: {
    today: day,
    streak_days: 1,
    days: [day],
    last_active_on: '2027-01-02',
  },
  rewards,
  words_due: 0,
  lessons: { completed: 3, available: 9 },
  mastery: { learning: 2, needs_review: 0, mastered: 1 },
}

it('shows who the student is and the measured level', async () => {
  const request = vi.fn(async (path: string) => ({
    data: path.endsWith('home')
      ? home
      : {
          state: 'VERIFIED',
          assessed_at: '2027-01-01T00:00:00Z',
          domains: [
            {
              domain: 'GRAMMAR',
              ability_band: 'A1',
              confidence_status: 'HIGH',
              coverage_complete: true,
            },
          ],
        },
  })) as unknown as AuthorizedApiRequest
  render(<StudentProfilePage request={request} locale="en" />)
  await screen.findByText('An')
  expect(screen.getByText('A1')).toBeDefined()
})

it('offers a retry when the profile cannot be read', async () => {
  const request = vi.fn(async () => {
    throw new AppError('retryable-dependency', 'private')
  }) as unknown as AuthorizedApiRequest
  render(<StudentProfilePage request={request} locale="en" />)
  await screen.findByRole('button', { name: 'Try again' })
})
