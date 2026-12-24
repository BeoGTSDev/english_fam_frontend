// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import type { AuthorizedApiRequest } from '../../shared/api/api-client'
import { EditRows } from '../../shared/ui/EditRow'
import { ReminderRow } from './index'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
const words = {
  edit: 'Change',
  add: 'Add',
  cancel: 'Cancel',
  save: 'Save',
  working: 'Working',
  empty: 'Empty',
  saved: 'Saved',
}
const show = (saved: string | null = null) => {
  const sent: unknown[] = []
  let time = saved
  const request = vi.fn(async (_path: string, init?: RequestInit) => {
    if (init?.method === 'POST') {
      const body = JSON.parse(String(init.body)) as { time: string | null }
      sent.push(body)
      time = body.time
    }
    return { data: { time, public_key: 'key' } }
  })
  render(
    <EditRows words={words}>
      <ul>
        <ReminderRow
          request={request as unknown as AuthorizedApiRequest}
          locale="en"
        />
      </ul>
    </EditRows>,
  )
  return sent
}
const device = (permission: NotificationPermission) => {
  vi.stubGlobal('PushManager', class {})
  vi.stubGlobal('Notification', { requestPermission: async () => permission })
  const subscribe = vi.fn(async () => ({ endpoint: 'https://push.test/a' }))
  vi.stubGlobal(
    'navigator',
    Object.assign(Object.create(navigator), {
      serviceWorker: {
        getRegistration: async () => ({ pushManager: { subscribe } }),
      },
    }),
  )
  return subscribe
}

it('is off until a time is saved, and can be turned off again', async () => {
  const user = userEvent.setup()
  const subscribe = device('granted')
  const sent = show()
  await user.click(
    await screen.findByRole('button', { name: /Study reminder/ }),
  )
  expect(sent).toEqual([])
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await screen.findByText('Every day at 19:00')
  expect(subscribe).toHaveBeenCalledWith({
    userVisibleOnly: true,
    applicationServerKey: 'key',
  })
  await user.click(screen.getByRole('button', { name: /Study reminder/ }))
  await user.click(screen.getByRole('combobox'))
  await user.click(screen.getByRole('option', { name: 'Off' }))
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await screen.findByText('Off')
  expect(sent).toEqual([
    { time: '19:00', endpoint: 'https://push.test/a' },
    { time: null },
  ])
})

it('explains how to allow notifications after they were refused', async () => {
  const user = userEvent.setup()
  device('denied')
  const sent = show()
  await user.click(
    await screen.findByRole('button', { name: /Study reminder/ }),
  )
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await screen.findByText(/Notifications are turned off/)
  expect(sent).toEqual([])
})

it('says what to do where reminders cannot be shown', async () => {
  show()
  await userEvent.click(
    await screen.findByRole('button', { name: /Study reminder/ }),
  )
  await screen.findByText(/This browser cannot show reminders/)
})

it('can be turned off on a device that cannot show reminders', async () => {
  const user = userEvent.setup()
  const sent = show('19:00')
  await user.click(
    await screen.findByRole('button', { name: /Study reminder/ }),
  )
  expect(screen.getByRole('combobox').textContent).toContain('Off')
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(sent).toEqual([{ time: null }]))
})
