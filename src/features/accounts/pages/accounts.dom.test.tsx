// @vitest-environment jsdom
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { useState } from 'react'
import userEvent from '@testing-library/user-event'
import { cloneElement } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import type { AuthorizedApiRequest } from '../../../shared/api/api-client'
import { AppError } from '../../../shared/errors/app-error'
import { AccountsPage } from './AccountsPage'
import { AccountPage } from './AccountPage'
import { downloadAccountGuide } from '../guide/account-guide'
import { FirstDetails } from './FirstDetails'
import { AddressField } from '../components/AddressField'
import { accountsCopy } from '../accounts.copy'
import type { FoundAddress } from '../accounts.types'
import { MyAccountPage } from './MyAccountPage'

vi.mock('../guide/account-guide', () => ({ downloadAccountGuide: vi.fn() }))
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
  guardian_name: 'Synthetic guardian',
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
    /** What was saved; a search while typing depends on the speed. */
    posts: () =>
      request.mock.calls.filter(
        (call) => call[1]?.method && call[0] !== 'address-search',
      ),
  }
}
const key = (call: [string, RequestInit?]) =>
  new Headers(call[1]!.headers).get('Idempotency-Key')
const listed = { data: people, meta: { next_cursor: null } }

const menu = async (
  user: ReturnType<typeof userEvent.setup>,
  name: string,
  action: string,
) => {
  await user.click(
    await screen.findByRole('button', { name: `Actions: ${name}` }),
  )
  await user.click(screen.getByRole('button', { name: `${action}: ${name}` }))
}
const choose = async (
  user: ReturnType<typeof userEvent.setup>,
  label: RegExp,
  option: string,
) => {
  await user.click(screen.getByRole('combobox', { name: label }))
  await user.click(screen.getByRole('option', { name: option }))
}
const body = (call: [string, RequestInit?]) =>
  JSON.parse(call[1]!.body as string) as unknown
const openForm = async (user: ReturnType<typeof userEvent.setup>) => {
  await screen.findByRole('region', { name: 'Accounts' })
  await user.click(screen.getByRole('button', { name: 'Create an account' }))
}
const details = (id: string, extra = {}) => ({
  data: {
    ...people.find((item) => item.profile_id === id)!,
    locale: 'vi-VN',
    date_of_birth: null,
    gender: null,
    address: null,
    assignments: [],
    ...extra,
  },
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

it('reads every page and offers no actions on an administrator', async () => {
  const { request } = server((path) =>
    path.includes('cursor=guardian')
      ? { data: people.slice(2), meta: { next_cursor: null } }
      : { data: people.slice(0, 2), meta: { next_cursor: 'guardian' } },
  )
  render(<AccountsPage request={request} locale="en" />)
  const cards = await screen.findByRole('region', { name: 'Accounts' })
  expect(within(cards).getAllByRole('link')).toHaveLength(4)
  expect(
    screen
      .getByRole('link', { name: 'Synthetic student' })
      .getAttribute('href'),
  ).toBe('#/account/student')
  expect(
    screen.queryByRole('button', { name: 'Actions: Synthetic admin' }),
  ).toBeNull()
})

it('fills in the email and password and retries with the same key', async () => {
  let attempts = 0
  const { request, posts } = server((path, init) => {
    if (!init?.method)
      return {
        data: [
          ...people,
          {
            ...person('old', 'STUDENT', 'DISABLED'),
            email: 'cuonglm1@efa.com',
          },
        ],
        meta: { next_cursor: null },
      }
    if (path !== 'auth/admin-create-user') return { data: {} }
    return ++attempts === 1
      ? new AppError('retryable-dependency', 'private detail')
      : { data: { profile_id: 'new' } }
  })
  const user = userEvent.setup()
  render(<AccountsPage request={request} locale="en" />)
  await openForm(user)
  await user.type(screen.getByLabelText('Full name'), 'Lê Mạnh Cường')
  const email = screen.getByLabelText(
    /Email for signing in/,
  ) as HTMLInputElement
  expect(email.value).toBe('CuongLM2')
  const password = (screen.getByLabelText('Password') as HTMLInputElement).value
  expect(password).toMatch(/^([a-hjkmnp-z1-9]{4}-){3}[a-hjkmnp-z1-9]{4}$/)
  // The person fills in the rest at the first sign-in.
  expect(screen.queryByRole('combobox', { name: /^Day/ })).toBeNull()
  const submit = () =>
    user.click(screen.getByRole('button', { name: 'Create account' }))
  await submit()
  expect((await screen.findByRole('alert')).textContent).toContain(
    'did not confirm',
  )
  await submit()
  const ready = await screen.findByRole('dialog', {
    name: 'The account is ready',
  })
  expect(ready.textContent).toContain('CuongLM2@efa.com')
  expect(ready.textContent).toContain(password)
  expect(
    within(ready).getByRole('button', { name: 'Download the PDF guide' }),
  ).toBeDefined()
  expect(posts().map((call) => call[0])).toEqual([
    'auth/admin-create-user',
    'auth/admin-create-user',
  ])
  expect(key(posts()[0]!)).toBe(key(posts()[1]!))
  expect(body(posts()[1]!)).toEqual({
    role: 'STUDENT',
    display_name: 'Lê Mạnh Cường',
    email: 'CuongLM2@efa.com',
    initial_password: password,
    locale: 'vi-VN',
    credential_delivery: 'ADMIN_MANAGED',
  })
  await user.click(within(ready).getByRole('button', { name: 'Done' }))
  expect(document.body.textContent).not.toContain(password)
})

it('keeps an email typed by hand and explains a used one', async () => {
  const { request, posts } = server((_path, init) =>
    init?.method
      ? new AppError('validation', 'private detail', {
          code: 'ACCOUNT_PROVISIONING_REJECTED',
        })
      : listed,
  )
  const user = userEvent.setup()
  render(<AccountsPage request={request} locale="en" />)
  await openForm(user)
  await user.click(screen.getByLabelText('Guardian'))
  const email = screen.getByLabelText(/Email for signing in/)
  await user.type(email, 'mom')
  await user.type(screen.getByLabelText('Full name'), 'Mẹ Hoa')
  expect((email as HTMLInputElement).value).toBe('mom')
  expect(screen.queryByRole('combobox', { name: /^School grade/ })).toBeNull()
  const submit = () =>
    user.click(screen.getByRole('button', { name: 'Create account' }))
  await submit()
  expect((await screen.findByRole('alert')).textContent).toBe(
    'This email is already used by another account. It may be a deleted one, which you can restore.',
  )
  await submit()
  expect(posts()).toHaveLength(2)
  expect(key(posts()[0]!)).not.toBe(key(posts()[1]!))
})

it('asks before pausing an account', async () => {
  const { request, posts } = server((_path, init) =>
    init?.method ? { data: {} } : listed,
  )
  const user = userEvent.setup()
  render(<AccountsPage request={request} locale="en" />)
  await menu(user, 'Synthetic student', 'Pause')
  const dialog = () => screen.getByRole('dialog', { name: 'Pause' })
  expect(dialog().textContent).toContain('Synthetic student')
  await user.click(
    within(dialog()).getAllByRole('button', { name: 'Cancel' })[1]!,
  )
  expect(posts()).toHaveLength(0)
  await menu(user, 'Synthetic student', 'Pause')
  await user.click(within(dialog()).getByRole('button', { name: 'Pause' }))
  await screen.findByText('Account updated: Synthetic student.')
  expect(body(posts()[0]!)).toEqual({
    profile_id: 'student',
    account_status: 'SUSPENDED',
  })
})

it('sets a new password and sends a changed one as a new command', async () => {
  let attempts = 0
  const user = userEvent.setup()
  const { request, posts } = server((_path, init) => {
    if (!init?.method) return listed
    return ++attempts < 3
      ? new AppError('retryable-dependency', 'private detail')
      : { data: {} }
  })
  render(<AccountsPage request={request} locale="en" />)
  await menu(user, 'Synthetic student', 'Set a new password')
  const input = screen.getByLabelText('New password') as HTMLInputElement
  const suggested = input.value
  expect(suggested).toHaveLength(19)
  const save = () => user.click(screen.getByRole('button', { name: 'Save' }))
  await save()
  await save()
  await user.type(input, '2')
  await save()
  await screen.findByText('New password set for Synthetic student.')
  expect(screen.queryByLabelText('New password')).toBeNull()
  const [first, second, third] = posts()
  expect(first![0]).toBe('admin/accounts/student/password')
  expect(key(first!)).toBe(key(second!))
  expect(key(third!)).not.toBe(key(first!))
  expect(body(third!)).toEqual({ new_password: `${suggested}2` })
})

it('moves a deleted account to its own list and restores it', async () => {
  let deleted = false
  const user = userEvent.setup()
  const { request } = server((_path, init) => {
    if (init?.method) {
      deleted = (init.body as string).includes('DISABLED')
      return { data: {} }
    }
    return {
      data: people.map((item) =>
        item.profile_id === 'student' && deleted
          ? {
              ...item,
              account_status: 'DISABLED',
              closed_at: '2026-12-24T03:00:00.000Z',
            }
          : item,
      ),
      meta: { next_cursor: null },
    }
  })
  render(<AccountsPage request={request} locale="en-US" />)
  await menu(user, 'Synthetic student', 'Delete')
  await user.click(screen.getByRole('button', { name: 'Delete account' }))
  await screen.findByText('Account deleted: Synthetic student.')
  await user.click(await screen.findByRole('radio', { name: 'Deleted · 1' }))
  const cards = screen.getByRole('region', { name: 'Deleted' })
  expect(within(cards).getAllByRole('link')).toHaveLength(1)
  expect(within(cards).getByText('Deleted on Dec 24, 2026')).toBeDefined()
  await menu(user, 'Synthetic student', 'Restore')
  await screen.findByText('Account restored: Synthetic student.')
  await screen.findByText('No deleted accounts.')
  await user.click(screen.getByRole('radio', { name: 'In use · 4' }))
  expect(screen.getByText('Synthetic student')).toBeDefined()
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
  await choose(user, /^Account type/, 'Guardian')
  expect(screen.getByText('No account matches.')).toBeDefined()
})

it('shows a password only on request and hides it again', async () => {
  let answer: unknown = { data: { status: 'READABLE', password: 'shown-once' } }
  const { request, posts } = server((path, init) =>
    init?.method
      ? answer
      : path.startsWith('admin/accounts?')
        ? listed
        : details('student'),
  )
  const user = userEvent.setup()
  render(<AccountPage request={request} locale="en" param="student" />)
  const show = { name: 'Show: Password' }
  await user.click(await screen.findByRole('button', show))
  await screen.findByText('shown-once')
  expect(posts()[0]![0]).toBe('admin/accounts/student/password/view')
  await user.click(screen.getByRole('button', { name: 'Hide: Password' }))
  expect(screen.queryByText('shown-once')).toBeNull()
  answer = { data: { status: 'NOT_STORED', password: null } }
  await user.click(screen.getByRole('button', show))
  await screen.findByText(/set before the app could show it/)
})

it('changes one detail at a time and keeps the others', async () => {
  let saved = {}
  const { request, posts } = server((path, init) => {
    if (init?.method) {
      if (path.endsWith('/details'))
        saved = JSON.parse(init.body as string) as object
      return { data: {} }
    }
    return path.startsWith('admin/accounts?')
      ? listed
      : details('student', { school_grade: 'GRADE_2', ...saved })
  })
  const user = userEvent.setup()
  render(<AccountPage request={request} locale="en-US" param="student" />)
  const open = async (label: string) =>
    user.click(await screen.findByRole('button', { name: `Edit: ${label}` }))
  const save = () => user.click(screen.getByRole('button', { name: 'Save' }))
  await user.click(
    await screen.findByRole('button', { name: 'Add: Current address' }),
  )
  // One at a time, so nothing typed is lost.
  expect(
    screen.getByRole<HTMLButtonElement>('button', { name: 'Edit: Full name' })
      .disabled,
  ).toBe(true)
  const field = screen.getByLabelText('Current address (optional)')
  expect(document.activeElement).toBe(field)
  await user.type(field, 'Synthetic street 1')
  await save()
  await screen.findByText('Synthetic street 1')
  expect(screen.getByRole('status').textContent).toBe('Saved')
  expect(body(posts()[0]!)).toEqual({
    display_name: 'Synthetic student',
    email: 'student@example.test',
    locale: 'vi-VN',
    date_of_birth: null,
    gender: null,
    address: 'Synthetic street 1',
  })
  await open('School grade')
  await choose(user, /^School grade/, 'Grade 3')
  await save()
  await waitFor(() => expect(posts()).toHaveLength(2))
  expect(posts()[1]).toMatchObject([
    'admin/students/student/school-grade',
    { body: JSON.stringify({ school_grade: 'GRADE_3' }) },
  ])
})

it('links a guardian with the relationship, changes it and unlinks', async () => {
  let links: object[] = []
  const { request, posts } = server((path, init) => {
    if (init?.method) {
      links = path.endsWith('/revoke')
        ? []
        : [{ ...link, ...(body([path, init]) as object) }]
      return { data: {} }
    }
    return path.startsWith('admin/accounts?')
      ? listed
      : details('student', { assignments: links })
  })
  const user = userEvent.setup()
  render(<AccountPage request={request} locale="vi-VN" param="student" />)
  await screen.findByText('Chưa gán phụ huynh nào.')
  await user.click(screen.getByRole('button', { name: 'Thêm phụ huynh' }))
  const saved = () => user.click(screen.getByRole('button', { name: 'Lưu' }))
  await saved()
  screen.getByText('Hãy chọn người cần gán.')
  await choose(user, /^Chọn phụ huynh/, 'Synthetic guardian')
  await saved()
  screen.getByText('Hãy chọn quan hệ.')
  await choose(user, /^Quan hệ/, 'Bà nội')
  await saved()
  await screen.findByText('Bà nội của student')
  await user.click(screen.getByRole('button', { name: /^Sửa: Quan hệ/ }))
  await choose(user, /^Quan hệ/, 'Khác')
  await user.type(screen.getByLabelText('Quan hệ gì?'), 'Mẹ nuôi')
  await saved()
  await screen.findByText('Mẹ nuôi của student')
  await user.click(screen.getByRole('button', { name: /^Sửa: Quan hệ/ }))
  await user.click(
    screen.getByRole('button', { name: 'Bỏ gán: Synthetic guardian' }),
  )
  await user.click(screen.getByRole('button', { name: 'Bỏ gán' }))
  await screen.findByText('Chưa gán phụ huynh nào.')
  expect(posts().map((call) => [call[0], body(call)])).toEqual([
    [
      'admin/guardian-assignments',
      {
        guardian_id: 'guardian',
        student_id: 'student',
        relationship: 'PATERNAL_GRANDMOTHER',
        relationship_note: null,
      },
    ],
    [
      'admin/guardian-assignments/link/relationship',
      { relationship: 'OTHER', relationship_note: 'Mẹ nuôi' },
    ],
    ['admin/guardian-assignments/link/revoke', {}],
  ])
})

it('puts people into a household and asks before somebody leaves', async () => {
  const user = userEvent.setup()
  let home: string[] = ['guardian', 'student']
  const { request, posts } = server((path, init) => {
    if (!init?.method)
      return {
        ...listed,
        data: people.map((item) => ({
          ...item,
          household_id: home.includes(item.profile_id) ? 'home' : null,
          household_name: 'Synthetic home',
        })),
      }
    home = JSON.parse(init.body as string).member_ids
    return { data: { household_id: 'home' } }
  })
  render(<AccountsPage request={request} locale="en" />)
  await user.click(await screen.findByRole('radio', { name: /Households · 1/ }))
  const group = screen.getByRole('heading', { name: 'Synthetic home · 2' })
  expect(group).toBeTruthy()
  expect(screen.queryByText('Synthetic admin')).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Edit: Synthetic home' }))
  const dialog = within(screen.getByRole('dialog', { hidden: true }))
  await user.click(dialog.getByLabelText('Synthetic guardian'))
  await user.click(dialog.getByLabelText('Synthetic paused'))
  await user.click(dialog.getByRole('button', { name: 'Save', hidden: true }))
  expect(dialog.getByText(/Synthetic guardian will leave/)).toBeTruthy()
  expect(posts()).toHaveLength(0)
  await user.click(
    dialog.getByRole('button', { name: 'Save anyway', hidden: true }),
  )
  await screen.findByRole('heading', { name: 'Synthetic home · 2' })
  expect(posts()[0]![0]).toBe('admin/households/home')
  expect(JSON.parse(posts()[0]![1]!.body as string)).toEqual({
    name: 'Synthetic home',
    member_ids: ['student', 'paused'],
  })
})

it('does not count a household whose people are all deleted', async () => {
  const gone = {
    ...person('student', 'STUDENT', 'DISABLED'),
    household_id: 'home',
    household_name: 'Synthetic home',
  }
  const { request } = server(() => ({ ...listed, data: [people[0], gone] }))
  render(<AccountsPage request={request} locale="en" />)
  await userEvent.click(
    await screen.findByRole('radio', { name: /Households · 0/ }),
  )
  expect(screen.getByText('No household yet')).toBeTruthy()
  expect(screen.queryByText('No account matches.')).toBeNull()
})

it('fills in an address found on the map, or typed by hand', async () => {
  const place = {
    name: '1 Đường Mẫu',
    area: 'Phường Mới, Tỉnh A',
    former_area: 'Phường 1, Tỉnh A',
  }
  const searchAddress = vi.fn(
    async (): Promise<FoundAddress[] | null> => [place],
  )
  const Example = () => {
    const [value, setValue] = useState('')
    return (
      <AddressField
        api={{ searchAddress }}
        value={value}
        onChange={setValue}
        c={accountsCopy('vi-VN')}
      />
    )
  }
  const user = userEvent.setup()
  render(<Example />)
  const field = screen.getByRole<HTMLInputElement>('combobox')
  await user.type(field, '1 mẫ')
  await new Promise((done) => setTimeout(done, 600))
  expect(searchAddress).not.toHaveBeenCalled()
  await user.paste('u A')
  // It says at once that it is looking.
  screen.getByText(/Đang tìm/)
  await user.click(await screen.findByRole('option', { name: /1 Đường Mẫu/ }))
  // One pause, one search; the chosen text is not searched again.
  expect(field.value).toBe('1 Đường Mẫu, Phường Mới, Tỉnh A')
  await new Promise((done) => setTimeout(done, 600))
  expect(searchAddress).toHaveBeenCalledTimes(1)
  expect(screen.queryByRole('listbox')).toBeNull()

  searchAddress.mockResolvedValue(null)
  await user.type(field, ', nhà sau')
  await screen.findByText(/gõ tay/)
  // The next text is asked again; nothing found is said too.
  searchAddress.mockResolvedValue([])
  await user.type(field, ' b')
  await screen.findByText(/Không thấy trên bản đồ/)
  await user.type(field, '{Backspace}{Backspace}')
  expect(field.value).toBe('1 Đường Mẫu, Phường Mới, Tỉnh A, nhà sau')
})

it('skips the placement test with a reason', async () => {
  let state = 'REQUIRED'
  const { request, posts } = server((path, init) => {
    if (init?.method) {
      state = path.endsWith('/revoke') ? 'REQUIRED' : 'OVERRIDDEN'
      return { data: {} }
    }
    return path.startsWith('admin/accounts?')
      ? listed
      : details('student', { placement_state: state })
  })
  const user = userEvent.setup()
  render(<AccountPage request={request} locale="en" param="student" />)
  const skip = { name: 'Skip placement test' }
  await user.click(await screen.findByRole('button', skip))
  const dialog = within(screen.getByRole('dialog', skip))
  const save = dialog.getByRole('button', skip) as HTMLButtonElement
  const reason = screen.getByLabelText(/Why can this student skip/)
  await user.type(reason, '   ')
  expect(save.disabled).toBe(true)
  await user.type(reason, 'Tested at school')
  await user.click(save)
  await user.click(
    await screen.findByRole('button', { name: 'Require placement test' }),
  )
  await user.click(
    within(screen.getByRole('dialog')).getByRole('button', {
      name: 'Require placement test',
    }),
  )
  await screen.findByText(
    'Placement test required again for Synthetic student.',
  )
  expect(posts().map((call) => [call[0], body(call)])).toEqual([
    [
      'admin/students/student/placement-override',
      { reason: 'Tested at school' },
    ],
    ['admin/students/student/placement-override/revoke', {}],
  ])
})

it('lets a guardian change the own password and says who can see it', async () => {
  let right = false
  const { request, posts } = server(() =>
    right
      ? { data: { password_changed: true } }
      : new AppError('validation', 'private detail', {
          code: 'CURRENT_PASSWORD_WRONG',
        }),
  )
  const user = userEvent.setup()
  render(
    <MyAccountPage
      request={request}
      displayName="Synthetic guardian"
      role="GUARDIAN"
      locale="en"
    />,
  )
  await user.click(screen.getByRole('button', { name: 'Edit: Password' }))
  expect(
    screen.getByText(/The administrator can see this password/),
  ).toBeDefined()
  // The app explains it itself, not the browser.
  await user.click(screen.getByRole('button', { name: 'Save' }))
  expect(screen.getAllByText('Please fill this in.')).toHaveLength(2)
  expect(document.activeElement).toBe(screen.getByLabelText('Current password'))
  await user.type(screen.getByLabelText('Current password'), 'old')
  await user.type(screen.getByLabelText('New password'), 'synthetic-only-1')
  const save = () => user.click(screen.getByRole('button', { name: 'Save' }))
  await save()
  await screen.findByText('The current password is not correct.')
  right = true
  await save()
  await screen.findByText('Password changed. Other devices were signed out.')
  expect(screen.queryByLabelText('New password')).toBeNull()
  expect(body(posts()[1]!)).toEqual({
    current_password: 'old',
    new_password: 'synthetic-only-1',
  })
})

it('deletes permanently only with the 6-digit code', async () => {
  let codeIsSet = false
  let erased = false
  const { request, posts } = server((path, init) => {
    if (path === 'admin/deletion-code') return { data: { is_set: codeIsSet } }
    if (init?.method) {
      if (!(init.body as string).includes('204060'))
        return new AppError('validation', 'private detail', {
          code: 'DELETION_CODE_WRONG',
        })
      erased = true
      return { data: { erased: true } }
    }
    return {
      data: erased ? [] : [person('student', 'STUDENT', 'DISABLED')],
      meta: { next_cursor: null },
    }
  })
  const user = userEvent.setup()
  render(<AccountsPage request={request} locale="en" />)
  await user.click(await screen.findByRole('radio', { name: 'Deleted · 1' }))
  await menu(user, 'Synthetic student', 'Delete permanently')
  const link = await screen.findByRole('link', { name: 'Set a deletion code' })
  expect(link.getAttribute('href')).toBe('#/profile')
  await user.click(screen.getAllByRole('button', { name: 'Cancel' })[1]!)

  codeIsSet = true
  await menu(user, 'Synthetic student', 'Delete permanently')
  const dialog = screen.getByRole('dialog', {
    name: 'Delete permanently Synthetic student?',
  })
  expect(dialog.textContent).toContain('Synthetic student')
  expect(dialog.textContent).toContain('cannot be undone')
  const first = await screen.findByLabelText('Digit 1')
  const confirm = within(dialog).getByRole('button', {
    name: 'Delete permanently',
  }) as HTMLButtonElement
  await user.click(first)
  await user.keyboard('00000')
  expect(confirm.disabled).toBe(true)
  await user.keyboard('0')
  await user.click(confirm)
  await screen.findByText('The code is not correct.')
  const again = screen.getByLabelText('Digit 1') as HTMLInputElement
  expect(again.value).toBe('')
  expect(document.activeElement).toBe(again)
  await user.keyboard('204060')
  await user.click(confirm)
  await screen.findByText('Permanently deleted: Synthetic student.')
  await screen.findByText('No deleted accounts.')
  expect(posts().map((call) => call[0])).toEqual([
    'admin/accounts/student/erase',
    'admin/accounts/student/erase',
  ])
  expect(body(posts()[1]!)).toEqual({ code: '204060' })
})

it('lets an administrator set the deletion code with the sign-in password', async () => {
  let isSet = false
  const { request, posts } = server((path, init) => {
    if (init?.method) isSet = true
    return path === 'admin/deletion-code' ? { data: { is_set: isSet } } : {}
  })
  const user = userEvent.setup()
  render(
    <MyAccountPage
      request={request}
      displayName="Synthetic admin"
      role="ADMIN"
      locale="en"
    />,
  )
  await user.click(
    await screen.findByRole('button', {
      name: 'Add: Permanent deletion code',
    }),
  )
  await user.type(
    screen.getByLabelText('Your sign-in password'),
    'synthetic-password',
  )
  await user.click(screen.getByLabelText('Digit 1'))
  await user.keyboard('204060')
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await screen.findByText('Saved')
  await screen.findByRole('button', { name: 'Edit: Permanent deletion code' })
  expect(body(posts()[0]!)).toEqual({
    current_password: 'synthetic-password',
    code: '204060',
  })
})

it('leaves the password out of the guide unless the administrator adds it', async () => {
  vi.mocked(downloadAccountGuide).mockReset().mockResolvedValue()
  // What the server answers after the student changed the password alone.
  const { request, posts } = server((path, init) =>
    init?.method
      ? { data: { status: 'READABLE', password: 'chosen-by-the-student' } }
      : path.startsWith('admin/accounts?')
        ? listed
        : details('student'),
  )
  const user = userEvent.setup()
  render(<AccountPage request={request} locale="en" param="student" />)
  const download = async (withPassword: boolean) => {
    await user.click(
      await screen.findByRole('button', {
        name: 'Download: Sign-in guide (PDF)',
      }),
    )
    if (withPassword) await user.click(screen.getByRole('checkbox'))
    await user.click(
      screen.getByRole('button', { name: 'Download the PDF guide' }),
    )
    expect(screen.queryByRole('dialog')).toBeNull()
  }
  await download(false)
  expect(posts()).toHaveLength(0)
  await download(true)
  const person = {
    role: 'STUDENT',
    display_name: 'Synthetic student',
    email: 'student@example.test',
  }
  expect(
    vi.mocked(downloadAccountGuide).mock.calls.map((call) => call[0]),
  ).toEqual([
    { ...person, password: null },
    { ...person, password: 'chosen-by-the-student' },
  ])
})

const own = (missing: string[], extra = {}) => ({
  data: {
    date_of_birth: null,
    gender: null,
    address: null,
    school_grade: null,
    missing,
    ...extra,
  },
})
const first = (request: AuthorizedApiRequest) =>
  render(
    <FirstDetails
      request={request}
      locale="en"
      displayName="Bé An"
      onSignOut={() => {}}
    >
      The app
    </FirstDetails>,
  )

it('asks a student for the missing details once, before the app', async () => {
  let answer = own(['date_of_birth', 'gender', 'school_grade'])
  const { request, posts } = server((_path, init) => {
    if (init?.method) answer = own([])
    return answer
  })
  const user = userEvent.setup()
  first(request)
  const start = () => user.click(screen.getByRole('button', { name: 'Start' }))
  await screen.findByText('Hello Bé An!')
  expect(screen.queryByText('The app')).toBeNull()
  const problem = () => screen.getByRole('alert').textContent
  await choose(user, /^Day/, '5')
  await start()
  expect(problem()).toContain('day, month and year')
  await choose(user, /^Month/, '9')
  await choose(user, /^Year/, '2017')
  await start()
  expect(problem()).toContain('gender')
  await user.click(screen.getByLabelText('Male'))
  await start()
  expect(problem()).toContain('school grade')
  await choose(user, /^School grade/, 'Grade 3')
  await start()
  expect(await screen.findByText('The app')).toBeDefined()
  expect(posts()[0]![0]).toBe('me/details')
  expect(body(posts()[0]!)).toEqual({
    date_of_birth: '2017-09-05',
    gender: 'MALE',
    address: null,
    school_grade: 'GRADE_3',
  })
})

it('opens the app when nothing is missing or the question cannot load', async () => {
  first(server(() => own([])).request)
  expect(await screen.findByText('The app')).toBeDefined()
  cleanup()
  first(server(() => new AppError('unknown', 'private detail')).request)
  expect(await screen.findByText('The app')).toBeDefined()
})

it('lets a guardian change the own details in the profile', async () => {
  let answer = own([], { date_of_birth: '1988-06-12', gender: 'FEMALE' })
  const { request, posts } = server((_path, init) => {
    if (init?.method)
      answer = own([], JSON.parse(init.body as string) as object)
    return answer
  })
  const user = userEvent.setup()
  const page = (
    <MyAccountPage
      request={request}
      displayName="Mẹ Hoa"
      role="GUARDIAN"
      locale="en-US"
    />
  )
  // The birthday starts at midnight in Vietnam.
  vi.setSystemTime('2026-06-11T16:59:00Z')
  render(page)
  await screen.findByText('June 12, 1988 · 37 years old')
  cleanup()
  vi.setSystemTime('2026-06-11T17:00:00Z')
  render(page)
  await screen.findByText('June 12, 1988 · 38 years old')
  cleanup()
  render(cloneElement(page, { locale: 'vi-VN' }))
  await screen.findByText('Ngày 12 tháng 6 năm 1988 · 38 tuổi')
  cleanup()
  render(page)
  await screen.findByText('June 12, 1988 · 38 years old')
  vi.useRealTimers()
  expect(screen.queryByText('School grade')).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Add: Current address' }))
  await user.type(
    screen.getByLabelText('Current address (optional)'),
    'Synthetic street 3',
  )
  await user.click(screen.getByRole('button', { name: 'Save' }))
  expect(await screen.findByText('Synthetic street 3')).toBeDefined()
  expect(body(posts()[0]!)).toMatchObject({ school_grade: null })
})
