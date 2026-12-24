// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it } from 'vitest'
import { SignInPage } from './SignInPage'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

it('switches the sign-in language and remembers it on this device', async () => {
  const user = userEvent.setup()
  const page = (
    <SignInPage onSignIn={async () => ({ ok: false, reason: 'unavailable' })} />
  )
  render(page)
  expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeDefined()
  await user.click(screen.getByRole('button', { name: 'English' }))
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeDefined()
  cleanup()
  render(page)
  expect(screen.getByRole('button', { name: 'Tiếng Việt' })).toBeDefined()
})
