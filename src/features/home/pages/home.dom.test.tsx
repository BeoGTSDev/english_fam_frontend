// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { AppError } from '../../../shared/errors/app-error'
import { AdminHomePage } from './AdminHomePage'
import { StudentHomePage } from './StudentHomePage'

afterEach(cleanup)
const answer = (body: unknown) =>
  vi.fn().mockResolvedValue(body) as unknown as AuthorizedApiRequest
const session = '00000000-0000-4000-8000-000000000001'

it.each([
  [
    { session_id: null, placement_state: 'REQUIRED' },
    'Take the placement test',
  ],
  [
    { session_id: null, placement_state: 'OVERRIDDEN' },
    'Placement test skipped',
  ],
  [{ session_id: session, status: 'ACTIVE' }, 'Continue the placement test'],
  [{ session_id: session, status: 'VERIFIED' }, 'See your placement result'],
  [
    { session_id: session, status: 'RETEST_REQUIRED' },
    'Take the placement test again',
  ],
])('shows the student the right next step for %o', async (data, title) => {
  render(
    <StudentHomePage request={answer({ data })} locale="en" displayName="An" />,
  )
  expect(await screen.findByText(title)).toBeDefined()
  expect(screen.getByRole('link').getAttribute('href')).toBe('#/placement')
})

it('counts active people and offers a retry when loading fails', async () => {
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
  await screen.findByText('Chưa bắt đầu bài đầu vào')
  expect(
    [...view.container.querySelectorAll('dd')].map((item) => item.textContent),
  ).toEqual(['1', '1', '1', '1'])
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
