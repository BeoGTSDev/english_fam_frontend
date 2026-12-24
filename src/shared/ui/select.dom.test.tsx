// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { DateField } from './DateField'
import { Select } from './Select'

afterEach(cleanup)

const options = [
  { value: 'one', text: 'Lớp 1' },
  { value: 'two', text: 'Lớp 2' },
  { value: 'adult', text: 'Người lớn' },
]
function Example({ onChange }: { onChange: (value: string) => void }) {
  const [value, setValue] = useState('')
  return (
    <Select
      label="Lớp"
      placeholder="Chọn"
      options={options}
      value={value}
      onChange={(next) => {
        setValue(next)
        onChange(next)
      }}
    />
  )
}

it('opens, chooses by touch and shows the choice', async () => {
  const user = userEvent.setup()
  const onChange = vi.fn()
  render(<Example onChange={onChange} />)
  const box = screen.getByRole('combobox', { name: 'Lớp Chọn' })
  await user.click(box)
  await user.click(screen.getByRole('option', { name: 'Lớp 2' }))
  expect(onChange).toHaveBeenCalledExactlyOnceWith('two')
  expect(screen.queryByRole('listbox')).toBeNull()
  expect(box.textContent).toBe('Lớp 2')
  await user.click(box)
  fireEvent.pointerDown(document.body)
  expect(screen.queryByRole('listbox')).toBeNull()
})

it('works with the keyboard alone, also without accents', async () => {
  const user = userEvent.setup()
  const onChange = vi.fn()
  render(<Example onChange={onChange} />)
  await user.tab()
  await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')
  expect(onChange).toHaveBeenLastCalledWith('two')
  await user.keyboard('nguoi{Enter}')
  expect(onChange).toHaveBeenLastCalledWith('adult')
  await user.keyboard('{ArrowUp}{Home}{Escape}')
  expect(screen.queryByRole('listbox')).toBeNull()
  expect(onChange).toHaveBeenCalledTimes(2)
})

it('builds a complete date and keeps short months right', async () => {
  const user = userEvent.setup()
  const onChange = vi.fn()
  render(
    <DateField
      label="Ngày sinh"
      parts={{ day: 'Ngày', month: 'Tháng', year: 'Năm', none: '—' }}
      value=""
      onChange={onChange}
    />,
  )
  const choose = async (part: string, text: string) => {
    await user.click(
      screen.getByRole('combobox', { name: new RegExp(`^${part}`) }),
    )
    await user.click(screen.getByRole('option', { name: text }))
  }
  await choose('Ngày', 'Ngày 31')
  expect(onChange).toHaveBeenLastCalledWith(null)
  await choose('Tháng', 'Tháng 2')
  await choose('Năm', 'Năm 2016')
  expect(onChange).toHaveBeenLastCalledWith('2016-02-29')
  await choose('Năm', 'Năm 2015')
  expect(onChange).toHaveBeenLastCalledWith('2015-02-28')
})
