// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import { AppError } from '../../shared/errors/app-error'
import { OperationsPage } from './index'

afterEach(cleanup)
const health = (status: string, background: string, waiting = 0) => ({
  data: {
    status,
    checked_at: '2027-01-01T00:00:00Z',
    database: { status: 'OK', response_ms: 4 },
    background_work: { status: background, pending_events: waiting },
    assessments: { waiting_review: waiting, in_progress: 0 },
  },
})
const event = (id: string, action: string, outcome = 'SUCCEEDED') => ({
  id,
  created_at: '2027-01-01T00:00:00Z',
  action,
  outcome,
  actor_name: 'Lan',
  target_name: id === 'one' ? 'An' : null,
})
const show = (request: unknown) =>
  render(
    <OperationsPage request={request as AuthorizedApiRequest} locale="en" />,
  )

it('says that all is well and reads older changes page by page', async () => {
  const user = userEvent.setup()
  const request = vi.fn(async (path: string) =>
    path.endsWith('health')
      ? health('OK', 'OK')
      : path.includes('cursor=one')
        ? {
            data: [event('two', 'SOMETHING_NEW', 'FAILED')],
            meta: { next_cursor: null },
          }
        : {
            data: [event('one', 'ACCOUNT_PROVISIONED')],
            meta: { next_cursor: 'one' },
          },
  )
  show(request)
  await screen.findByText('Everything is working')
  await screen.findByText('Account created: An')
  await user.click(screen.getByRole('button', { name: 'Show older changes' }))
  await screen.findByText('Other change')
  expect(screen.getByText('Did not succeed')).toBeDefined()
  expect(
    screen.queryByRole('button', { name: 'Show older changes' }),
  ).toBeNull()
})

it('warns when background work has stopped and links to waiting results', async () => {
  show(
    vi.fn(async (path: string) =>
      path.endsWith('health')
        ? health('DEGRADED', 'DELAYED', 2)
        : { data: [], meta: { next_cursor: null } },
    ),
  )
  await screen.findByText('Some work in the background has stopped')
  expect(
    screen.getByRole('link', { name: 'Open the review page' }),
  ).toBeDefined()
  await screen.findByText('No change has been recorded yet.')
})

it('offers a retry when the server cannot be reached', async () => {
  show(
    vi.fn(async () => {
      throw new AppError('retryable-dependency', 'private')
    }),
  )
  expect(
    await screen.findAllByRole('button', { name: 'Try again' }),
  ).toHaveLength(2)
})
