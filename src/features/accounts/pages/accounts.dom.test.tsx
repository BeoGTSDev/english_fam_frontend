// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { AppError } from '../../../shared/errors/app-error'
import { AccountsPage } from './AccountsPage'
import { AssignmentsPage } from './AssignmentsPage'

afterEach(cleanup)

const person = (id: string, role: string, status = 'ACTIVE') => ({
  profile_id: id,
  role,
  display_name: `Synthetic ${id}`,
  email: `${id}@example.test`,
  account_status: status,
  placement_state: role === 'STUDENT' ? 'REQUIRED' : null,
})
const people = [
  person('admin', 'ADMIN'),
  person('guardian', 'GUARDIAN'),
  person('student', 'STUDENT'),
  person('paused', 'STUDENT', 'SUSPENDED'),
]
const link = {
  assignment_id: 'link',
  guardian_id: 'guardian',
  student_id: 'student',
  student_name: 'Synthetic student',
  assignment_status: 'ACTIVE',
}
type Handler = (path: string, init?: RequestInit) => unknown
const server = (handler: Handler) => {
  const request = vi.fn(async (path: string, init?: RequestInit) => {
    const answer = handler(path, init)
    if (answer instanceof Error) throw answer
    return answer
  })
  return {
    request: request as unknown as AuthorizedApiRequest,
    posts: () => request.mock.calls.filter((call) => call[1]?.method),
  }
}
const key = (call: [string, RequestInit?]) =>
  new Headers(call[1]!.headers).get('Idempotency-Key')
const listed = { data: people, meta: { next_cursor: null } }

const manage = async (user: ReturnType<typeof userEvent.setup>, name: string) =>
  user.click(await screen.findByRole('button', { name: `Manage: ${name}` }))
const fillForm = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('button', { name: 'Create an account' }))
  await user.type(screen.getByLabelText('Name'), 'New learner')
  await user.type(
    screen.getByLabelText('Email for signing in'),
    'New@Example.test',
  )
  await user.type(screen.getByLabelText('First password'), 'synthetic-only-1')
  await user.click(screen.getByRole('button', { name: 'Create account' }))
}

it('reads every page of accounts and protects the administrator row', async () => {
  const { request } = server((path) =>
    path.includes('cursor=guardian')
      ? { data: people.slice(2), meta: { next_cursor: null } }
      : { data: people.slice(0, 2), meta: { next_cursor: 'guardian' } },
  )
  render(<AccountsPage request={request} locale="en" />)
  const list = await screen.findByRole('list', { name: 'Accounts' })
  expect(within(list).getAllByRole('listitem')).toHaveLength(4)
  expect(
    screen.queryByRole('button', { name: 'Manage: Synthetic admin' }),
  ).toBeNull()
  await manage(userEvent.setup(), 'Synthetic paused')
  expect(
    screen.getByRole('button', { name: 'Reactivate: Synthetic paused' }),
  ).toBeDefined()
})

it('retries an uncertain creation with the same key, then clears the password', async () => {
  let attempts = 0
  const { request, posts } = server((_path, init) => {
    if (!init?.method) return listed
    return ++attempts === 1
      ? new AppError('retryable-dependency', 'private detail')
      : { data: {} }
  })
  const user = userEvent.setup()
  render(<AccountsPage request={request} locale="en" />)
  await fillForm(user)
  expect((await screen.findByRole('alert')).textContent).toContain(
    'did not confirm',
  )
  await user.click(screen.getByRole('button', { name: 'Create account' }))
  expect(
    await screen.findByText('Account created for New learner.'),
  ).toBeDefined()
  expect(key(posts()[0]!)).toBe(key(posts()[1]!))
  expect(JSON.parse(posts()[1]![1]!.body as string)).toEqual({
    role: 'STUDENT',
    display_name: 'New learner',
    email: 'new@example.test',
    initial_password: 'synthetic-only-1',
    locale: 'vi-VN',
    credential_delivery: 'ADMIN_MANAGED',
  })
  expect(screen.queryByRole('dialog')).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Create an account' }))
  expect(
    (screen.getByLabelText('First password') as HTMLInputElement).value,
  ).toBe('')
})

it('explains a used email and sends the corrected try with a new key', async () => {
  const { request, posts } = server((_path, init) =>
    init?.method
      ? new AppError('validation', 'private detail', {
          code: 'ACCOUNT_PROVISIONING_REJECTED',
        })
      : listed,
  )
  const user = userEvent.setup()
  render(<AccountsPage request={request} locale="en" />)
  await fillForm(user)
  expect((await screen.findByRole('alert')).textContent).toBe(
    'This email is already used by another account.',
  )
  await user.click(screen.getByRole('button', { name: 'Create account' }))
  expect(posts()).toHaveLength(2)
  expect(key(posts()[0]!)).not.toBe(key(posts()[1]!))
})

it('asks before pausing an account', async () => {
  const { request, posts } = server((_path, init) =>
    init?.method ? { data: {} } : listed,
  )
  const user = userEvent.setup()
  render(<AccountsPage request={request} locale="en" />)
  const pause = { name: 'Pause: Synthetic student' }
  await manage(user, 'Synthetic student')
  await user.click(screen.getByRole('button', pause))
  await user.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(posts()).toHaveLength(0)
  await user.click(screen.getByRole('button', pause))
  await user.click(screen.getByRole('button', { name: 'Yes, continue' }))
  expect(
    await screen.findByText('Account updated: Synthetic student.'),
  ).toBeDefined()
  expect(JSON.parse(posts()[0]![1]!.body as string)).toEqual({
    profile_id: 'student',
    account_status: 'SUSPENDED',
  })
})

it('skips the placement test with a reason, then requires it again', async () => {
  let state = 'REQUIRED'
  const { request, posts } = server((path, init) => {
    if (init?.method) {
      state = path.endsWith('/revoke') ? 'REQUIRED' : 'OVERRIDDEN'
      return { data: {} }
    }
    return {
      data: people.map((item) =>
        item.profile_id === 'student'
          ? { ...item, placement_state: state }
          : item,
      ),
      meta: { next_cursor: null },
    }
  })
  const user = userEvent.setup()
  render(<AccountsPage request={request} locale="en" />)
  await manage(user, 'Synthetic student')
  await user.click(
    screen.getByRole('button', {
      name: 'Skip placement test: Synthetic student',
    }),
  )
  const save = screen.getByRole('button', { name: 'Skip placement test' })
  const reason = screen.getByLabelText(/Why can this student skip/)
  await user.type(reason, '   ')
  expect((save as HTMLButtonElement).disabled).toBe(true)
  await user.type(reason, 'Tested at school')
  await user.click(save)
  await screen.findByText('Placement test: skipped')
  await manage(user, 'Synthetic student')
  await user.click(
    screen.getByRole('button', {
      name: 'Require placement test: Synthetic student',
    }),
  )
  await user.click(screen.getByRole('button', { name: 'Yes, continue' }))
  expect(
    await screen.findByText(
      'Placement test required again for Synthetic student.',
    ),
  ).toBeDefined()
  expect(
    posts().map((call) => [call[0], JSON.parse(call[1]!.body as string)]),
  ).toEqual([
    [
      'admin/students/student/placement-override',
      { reason: 'Tested at school' },
    ],
    ['admin/students/student/placement-override/revoke', {}],
  ])
})

it('links and unlinks a student in Vietnamese', async () => {
  let linked = false
  const { request, posts } = server((path, init) => {
    if (path.startsWith('admin/accounts?')) return listed
    if (!init?.method) return { data: { assignments: linked ? [link] : [] } }
    linked = !path.endsWith('/revoke')
    return { data: {} }
  })
  const user = userEvent.setup()
  render(<AssignmentsPage request={request} locale="vi-VN" />)
  await user.selectOptions(
    await screen.findByLabelText('Phụ huynh'),
    'guardian',
  )
  const students = await screen.findByLabelText('Học sinh cần gán')
  expect(within(students).queryByText(/Synthetic paused/)).toBeNull()
  await user.selectOptions(students, 'student')
  await user.click(screen.getByRole('button', { name: 'Gán học sinh' }))
  await user.click(
    await screen.findByRole('button', { name: 'Bỏ gán: Synthetic student' }),
  )
  await user.click(screen.getByRole('button', { name: 'Đúng, tiếp tục' }))
  expect(
    await screen.findByText('Phụ huynh này chưa được gán học sinh nào.'),
  ).toBeDefined()
  expect(posts().map((call) => call[0])).toEqual([
    'admin/guardian-assignments',
    'admin/guardian-assignments/link/revoke',
  ])
})

it('offers a retry when accounts cannot be loaded or verified', async () => {
  let broken = true
  const { request } = server(() =>
    broken ? { data: [{ profile_id: 'x' }], meta: {} } : listed,
  )
  const user = userEvent.setup()
  render(<AccountsPage request={request} locale="en" />)
  const retry = await screen.findByRole('button', { name: 'Try again' })
  broken = false
  await user.click(retry)
  expect(await screen.findByText('Synthetic guardian')).toBeDefined()
})

it('finds accounts without accents and by type', async () => {
  const { request } = server(() => ({
    data: [
      { ...person('one', 'STUDENT'), display_name: 'Bé Đức' },
      { ...person('two', 'GUARDIAN'), display_name: 'Mẹ Hoa' },
    ],
    meta: { next_cursor: null },
  }))
  const user = userEvent.setup()
  render(<AccountsPage request={request} locale="en" />)
  await user.type(
    await screen.findByLabelText('Search by name or email'),
    'duc',
  )
  expect(screen.getByText('Bé Đức')).toBeDefined()
  expect(screen.queryByText('Mẹ Hoa')).toBeNull()
  await user.selectOptions(screen.getByLabelText('Show'), 'GUARDIAN')
  expect(screen.getByText('No account matches.')).toBeDefined()
})

it('suggests a password that the server accepts', async () => {
  const { request } = server(() => listed)
  const user = userEvent.setup()
  render(<AccountsPage request={request} locale="en" />)
  await user.click(screen.getByRole('button', { name: 'Create an account' }))
  await user.click(screen.getByRole('button', { name: 'Suggest a password' }))
  const input = screen.getByLabelText('First password') as HTMLInputElement
  expect(input.type).toBe('text')
  expect(input.value).toMatch(/^([a-hjkmnp-z1-9]{4}-){3}[a-hjkmnp-z1-9]{4}$/)
})

it('saves the school grade of a student', async () => {
  const user = userEvent.setup()
  const { request, posts } = server((path) =>
    path.startsWith('admin/accounts') ? listed : { data: {} },
  )
  render(<AccountsPage request={request} locale="en" />)
  await manage(user, 'Synthetic student')
  await user.click(
    screen.getByRole('button', { name: 'Set school grade: Synthetic student' }),
  )
  await user.selectOptions(screen.getByLabelText('School grade'), 'Grade 3')
  await user.click(screen.getByRole('button', { name: 'Save grade' }))
  await screen.findByText('School grade saved for Synthetic student.')
  expect(posts()[0]).toMatchObject([
    'admin/students/student/school-grade',
    { body: JSON.stringify({ school_grade: 'GRADE_3' }) },
  ])
})
