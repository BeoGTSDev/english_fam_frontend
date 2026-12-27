// @vitest-environment jsdom
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import type { AppRole } from '../routes/route.types'
import { RoleLayout } from './RoleLayout'

window.scrollTo = () => {}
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
  const menu = within(screen.getByRole('navigation', { name: 'Main menu' }))
  expect(
    menu.getAllByRole('link').map((item) => item.getAttribute('href')),
  ).toEqual([
    '#/dashboard',
    '#/accounts',
    '#/weeks',
    '#/questions',
    '#/lessons',
    '#/curriculum',
    '#/test-sessions',
    '#/assessment-review',
    '#/operations',
  ])
  expect(screen.getByRole('main').getAttribute('aria-label')).toBe('Dashboard')
  const target = menu.getByRole('link', { name: 'Lessons' })
  await user.click(target)
  await waitFor(() => expect(target.getAttribute('aria-current')).toBe('page'))
  await waitFor(() =>
    expect(document.activeElement).toBe(screen.getByRole('main')),
  )
})

it.each([
  [
    'STUDENT',
    [
      '#/home',
      '#/path',
      '#/review',
      '#/words',
      '#/stories',
      '#/writing',
      '#/week',
      '#/progress',
    ],
  ],
  ['GUARDIAN', ['#/students', '#/marking']],
] as const)('shows %s only its own pages', (role, own) => {
  window.location.hash = '#/accounts'
  show(role)
  expect(new Set(links())).toEqual(new Set(own))
  expect(screen.queryByText('Create an account')).toBeNull()
})

it('follows the account language', async () => {
  show('GUARDIAN', 'vi-VN')
  await userEvent.click(
    screen.getByRole('button', { name: 'Tùy chọn tài khoản' }),
  )
  expect(screen.getByRole('button', { name: 'Đăng xuất' })).toBeDefined()
  expect(screen.getByRole('navigation', { name: 'Menu chính' })).toBeDefined()
})

it('opens the phone menu as a dialog and closes it after a choice', async () => {
  const user = userEvent.setup()
  show('ADMIN')
  await user.click(screen.getByRole('button', { name: 'Open menu' }))
  const drawer = within(screen.getByRole('dialog', { name: 'Menu' }))
  // Focus starts on the title, so no button looks chosen.
  expect(document.activeElement?.textContent).toBe('Menu')
  await user.click(drawer.getByRole('link', { name: 'Accounts' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(screen.getByRole('main').getAttribute('aria-label')).toBe('Accounts')
})

it.each(['ADMIN', 'GUARDIAN'] as const)(
  'keeps the %s profile and sign out behind one account button',
  async (role) => {
    const user = userEvent.setup()
    show(role)
    const button = screen.getByRole('button', { name: 'Account options' })
    expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull()
    await user.click(button)
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeDefined()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull()
    expect(document.activeElement).toBe(button)
    await user.click(button)
    await user.click(screen.getByRole('main'))
    expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull()
    await user.click(button)
    await user.click(screen.getByRole('link', { name: 'View profile' }))
    await waitFor(() =>
      expect(screen.getByRole('main').getAttribute('aria-label')).toBe(
        'My profile',
      ),
    )
    expect(
      within(screen.getByRole('main')).getByText('Synthetic'),
    ).toBeDefined()
  },
)
