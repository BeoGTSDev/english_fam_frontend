// @vitest-environment jsdom
import { useState } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it } from 'vitest'
import { CodeField } from './CodeField'

afterEach(cleanup)

function Form() {
  const [value, setValue] = useState('')
  return (
    <>
      <CodeField
        label="Code"
        digitLabel="Digit"
        value={value}
        onChange={setValue}
      />
      <output>{value}</output>
    </>
  )
}
const shown = () => screen.getByRole('status').textContent
const box = (number: number) => screen.getByLabelText(`Digit ${number}`)

it('moves on while typing, takes only digits and goes back while deleting', async () => {
  const user = userEvent.setup()
  render(<Form />)
  await user.click(box(4))
  expect(document.activeElement).toBe(box(1))
  await user.keyboard('12a3')
  expect(shown()).toBe('123')
  expect(document.activeElement).toBe(box(4))
  await user.keyboard('{Backspace}')
  expect(shown()).toBe('12')
  expect(document.activeElement).toBe(box(3))
  await user.keyboard('4567')
  expect(shown()).toHaveLength(6)
  await user.click(box(1))
  await user.keyboard('9')
  expect(shown()![0]).toBe('9')
  expect((box(1) as HTMLInputElement).type).toBe('password')
})

it('takes a pasted code', async () => {
  const user = userEvent.setup()
  render(<Form />)
  await user.click(box(1))
  await user.paste('204 060')
  expect(shown()).toBe('204060')
})
