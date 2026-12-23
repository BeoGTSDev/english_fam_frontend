// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import type { AppRole } from '../routes/route.types'
import { RoleLayout } from './RoleLayout'

afterEach(() => {
  cleanup()
  window.location.hash = ''
})

const request = vi.fn(async (path: string) =>
  path.startsWith('admin/')
    ? { data: [], meta: { next_cursor: null } }
    : { data: { session_id: null } },
) as unknown as AuthorizedApiRequest

const show = (role: AppRole, locale = 'en') =>
  render(
    <RoleLayout
      role={role}
      displayName="Synthetic"
      locale={locale}
      request={request}
      onSignOut={() => {}}
    />,
  )
const links = () =>
  screen.getAllByRole('link').map((item) => item.getAttribute('href'))

it('moves between Admin pages, marks the current one and moves focus', async () => {
  const user = userEvent.setup()
  show('ADMIN')
  expect(links()).toEqual([
    '#/accounts',
    '#/assignments',
    '#/assessment-review',
  ])
  expect(screen.getByRole('main').getAttribute('aria-label')).toBe('Accounts')
  const target = screen.getByRole('link', { name: 'Guardians and students' })
  await user.click(target)
  await waitFor(() => expect(target.getAttribute('aria-current')).toBe('page'))
  expect(document.activeElement).toBe(screen.getByRole('main'))
})

it.each([
  ['STUDENT', '#/placement'],
  ['GUARDIAN', '#/students'],
] as const)('shows %s only its own pages', (role, entry) => {
  window.location.hash = '#/accounts'
  show(role)
  expect(links()).toEqual([entry])
  expect(screen.queryByText('Create an account')).toBeNull()
})

it('follows the account language', () => {
  show('GUARDIAN', 'vi-VN')
  expect(screen.getByRole('button', { name: 'Đăng xuất' })).toBeDefined()
  expect(screen.getByRole('navigation', { name: 'Menu chính' })).toBeDefined()
})
